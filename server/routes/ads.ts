import { Router } from 'express';
import { query, queryOne, execute, type Row } from '../db.js';
import { newId, requireAdmin, logActivity } from '../auth.js';
import { ah, badRequest, str, optStr, rateLimit } from '../http.js';
import type { Advertisement } from '../../src/types/index.js';
import { driveFileId, isDriveFolder } from '../../src/types/media.js';

const TYPES = ['image', 'text', 'card', 'video'] as const;
const THEMES = ['red', 'blue', 'green', 'amber', 'purple', 'dark'] as const;
const PLACEMENTS = ['explore', 'dashboard', 'both'] as const;

const iso = (d: unknown) => (d ? new Date(d as string).toISOString() : undefined);
const opt = <T>(v: T | null | undefined) => (v === null ? undefined : v);

function toAd(r: Row, forAdmin: boolean): Advertisement {
  const ad: Advertisement = {
    id: r.id,
    type: r.type,
    title: r.title,
    body: opt(r.body),
    imageUrl: opt(r.image_url),
    videoUrl: opt(r.video_url),
    linkUrl: r.link_url,
    buttonLabel: opt(r.button_label),
    theme: r.theme,
    placement: r.placement,
    displaySeconds: Number(r.display_seconds) || 6,
  };
  if (forAdmin) {
    ad.isActive = Boolean(r.is_active);
    ad.startsAt = iso(r.starts_at);
    ad.endsAt = iso(r.ends_at);
    ad.sortOrder = Number(r.sort_order) || 0;
    ad.clicks = Number(r.clicks) || 0;
    ad.createdAt = iso(r.created_at);
  }
  return ad;
}

// A page of this site ("/publish", not "//evil.com") or a full http(s) address
const isLink = (v: string) => /^\/(?!\/)\S*$/.test(v) || /^https?:\/\/\S+$/i.test(v);

/** Validate the ad from the request body; returns the DB columns or an error message. */
export function adColumns(b: any): { cols: Record<string, unknown> } | { error: string } {
  const type = TYPES.find((t) => t === b?.type);
  if (!type) return { error: 'Choose an ad type.' };
  const title = str(b.title, 150);
  if (!title) return { error: 'Please enter a title.' };
  const body = optStr(b.body, 1_000);
  const imageUrl = optStr(b.imageUrl, 2_000);
  const videoUrl = optStr(b.videoUrl, 2_000);
  const linkUrl = str(b.linkUrl, 2_000);

  if (!linkUrl || !isLink(linkUrl)) {
    return { error: 'Link must be a page of this site (like /publish) or a full address starting with https://' };
  }
  if ((type === 'image' || type === 'card') && !imageUrl) return { error: 'This ad type needs a picture link.' };
  if (type === 'video' && !videoUrl) return { error: 'A video ad needs a video link (.mp4 or .webm).' };
  if (type === 'text' && !body) return { error: 'A text ad needs a message.' };
  for (const [label, url] of [
    ['Picture', imageUrl],
    ['Video', videoUrl],
  ] as const) {
    if (url && !isLink(url)) return { error: `${label} link must start with https:// (or / for a file on this site).` };
  }
  if (isDriveFolder(imageUrl)) {
    return { error: 'That picture link is a Google Drive folder. Open the picture itself in Drive and copy its link.' };
  }
  if (videoUrl && (driveFileId(videoUrl) || isDriveFolder(videoUrl))) {
    return {
      error: 'Google Drive videos cannot play inside the ad. Use a direct .mp4 or .webm link, or make it a picture ad.',
    };
  }

  const date = (v: unknown, label: string): Date | null | { error: string } => {
    if (v === undefined || v === null || v === '') return null;
    const d = new Date(String(v));
    return Number.isNaN(d.getTime()) ? { error: `${label} is not a valid date.` } : d;
  };
  const startsAt = date(b.startsAt, 'Start date');
  if (startsAt && 'error' in startsAt) return startsAt;
  const endsAt = date(b.endsAt, 'End date');
  if (endsAt && 'error' in endsAt) return endsAt;
  if (startsAt instanceof Date && endsAt instanceof Date && endsAt < startsAt) {
    return { error: 'The end date is before the start date.' };
  }

  const seconds = Math.round(Number(b.displaySeconds));
  return {
    cols: {
      type,
      title,
      body: body ?? null,
      image_url: imageUrl ?? null,
      video_url: videoUrl ?? null,
      link_url: linkUrl,
      button_label: optStr(b.buttonLabel, 40) ?? null,
      theme: THEMES.find((t) => t === b.theme) ?? 'red',
      placement: PLACEMENTS.find((p) => p === b.placement) ?? 'both',
      display_seconds: Number.isFinite(seconds) ? Math.min(60, Math.max(3, seconds)) : 6,
      is_active: b.isActive === false ? 0 : 1,
      starts_at: startsAt,
      ends_at: endsAt,
      sort_order: Number.isFinite(Number(b.sortOrder)) ? Math.round(Number(b.sortOrder)) : 0,
    },
  };
}

// ---- Public: the ads a page shows ---------------------------------------------------

export const adsRouter = Router();

adsRouter.get(
  '/',
  ah(async (req, res) => {
    const placement = req.query.placement === 'dashboard' ? 'dashboard' : 'explore';
    const rows = await query<Row>(
      `SELECT * FROM advertisements
       WHERE is_active = 1
         AND placement IN (?, 'both')
         AND (starts_at IS NULL OR starts_at <= UTC_TIMESTAMP(3))
         AND (ends_at IS NULL OR ends_at >= UTC_TIMESTAMP(3))
       ORDER BY sort_order, created_at DESC
       LIMIT 20`,
      [placement],
    );
    res.json(rows.map((r) => toAd(r, false)));
  }),
);

// Counts a click on an ad (the page then opens the ad's link)
adsRouter.post(
  '/:id/click',
  rateLimit({ windowMs: 60_000, max: 30, message: 'Too many clicks. Please wait a moment.' }),
  ah(async (req, res) => {
    await execute('UPDATE advertisements SET clicks = clicks + 1 WHERE id = ? AND is_active = 1', [req.params.id]);
    res.json({ ok: true });
  }),
);

// ---- Admin: manage ads -----------------------------------------------------------------

export const adminAdsRouter = Router();
adminAdsRouter.use(requireAdmin);

const allAds = async () =>
  (await query<Row>('SELECT * FROM advertisements ORDER BY sort_order, created_at DESC')).map((r) => toAd(r, true));

adminAdsRouter.get(
  '/',
  ah(async (_req, res) => {
    res.json(await allAds());
  }),
);

adminAdsRouter.post(
  '/',
  ah(async (req, res) => {
    const result = adColumns(req.body);
    if ('error' in result) return badRequest(res, result.error);
    const names = Object.keys(result.cols);
    await execute(
      `INSERT INTO advertisements (id, ${names.join(', ')}) VALUES (?, ${names.map(() => '?').join(', ')})`,
      [newId('ad'), ...Object.values(result.cols)],
    );
    await logActivity(req.user, `Created advertisement: ${result.cols.title}`, '', req.ip);
    res.status(201).json(await allAds());
  }),
);

adminAdsRouter.put(
  '/:id',
  ah(async (req, res) => {
    const existing = await queryOne<Row>('SELECT id FROM advertisements WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Advertisement not found.' });
    const result = adColumns(req.body);
    if ('error' in result) return badRequest(res, result.error);
    const names = Object.keys(result.cols);
    await execute(`UPDATE advertisements SET ${names.map((n) => `${n} = ?`).join(', ')} WHERE id = ?`, [
      ...Object.values(result.cols),
      req.params.id,
    ]);
    await logActivity(req.user, `Updated advertisement: ${result.cols.title}`, '', req.ip);
    res.json(await allAds());
  }),
);

// Pause / resume without editing the rest
adminAdsRouter.patch(
  '/:id/active',
  ah(async (req, res) => {
    const r = await execute('UPDATE advertisements SET is_active = ? WHERE id = ?', [req.body?.isActive ? 1 : 0, req.params.id]);
    if (!r.affectedRows) return res.status(404).json({ error: 'Advertisement not found.' });
    res.json(await allAds());
  }),
);

adminAdsRouter.delete(
  '/:id',
  ah(async (req, res) => {
    const ad = await queryOne<Row>('SELECT title FROM advertisements WHERE id = ?', [req.params.id]);
    if (!ad) return res.status(404).json({ error: 'Advertisement not found.' });
    await execute('DELETE FROM advertisements WHERE id = ?', [req.params.id]);
    await logActivity(req.user, `Deleted advertisement: ${ad.title}`, '', req.ip);
    res.json(await allAds());
  }),
);
