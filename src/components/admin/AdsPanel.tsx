import React, { useCallback, useEffect, useState } from 'react';
import { Megaphone, Image as ImageIcon, Type, LayoutTemplate, Video, Pencil, Trash2, Pause, Play, MousePointerClick } from 'lucide-react';
import { api, type AdInput } from '../../services/api';
import type { Advertisement, AdType, AdTheme, AdPlacement } from '../../types';
import { AdView, AD_THEMES } from '../ads/AdSlot';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { driveFileId, isDriveFolder, pictureSrc } from '../../types/media';

/** Tries to load the picture link and says whether it works (Drive links included) */
const PictureCheck: React.FC<{ url: string }> = ({ url }) => {
  const [state, setState] = useState<'idle' | 'loading' | 'ok' | 'error'>('idle');
  const trimmed = url.trim();
  const folder = isDriveFolder(trimmed);
  const drive = !!driveFileId(trimmed);

  useEffect(() => {
    if (!/^https?:\/\/\S+$/.test(trimmed) || folder) return setState('idle');
    setState('loading');
    const img = new Image();
    // Wait a moment so typing doesn't fire a request per key
    const t = setTimeout(() => {
      img.onload = () => setState('ok');
      img.onerror = () => setState('error');
      img.src = pictureSrc(trimmed)!;
    }, 400);
    return () => {
      clearTimeout(t);
      img.onload = img.onerror = null;
    };
  }, [trimmed, folder]);

  if (folder) {
    return <p className="text-[11px] text-red-600 mt-1">That is a Drive folder. Open the picture itself in Drive and copy its link.</p>;
  }
  if (state === 'loading') return <p className="text-[11px] text-soil-500 mt-1">Checking the picture…</p>;
  if (state === 'ok') {
    return <p className="text-[11px] text-emerald-700 mt-1">✓ Picture found{drive ? ' (Google Drive)' : ''}.</p>;
  }
  if (state === 'error') {
    return (
      <p className="text-[11px] text-red-600 mt-1">
        {drive
          ? 'This Drive picture cannot be opened. In Drive, choose Share → General access → "Anyone with the link", then try again.'
          : 'This picture cannot be loaded. Check that the link opens the picture itself.'}
      </p>
    );
  }
  return null;
};

const inputCls = 'w-full text-xs bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900 placeholder-soil-400';
const labelCls = 'block text-[11px] font-bold uppercase tracking-wider text-soil-600 mb-1';

const TYPES: { id: AdType; label: string; hint: string; Icon: typeof ImageIcon }[] = [
  { id: 'image', label: 'Picture banner', hint: 'A wide picture', Icon: ImageIcon },
  { id: 'text', label: 'Text', hint: 'Headline, message and button on a colour', Icon: Type },
  { id: 'card', label: 'Picture + text', hint: 'Picture on the left, text and button', Icon: LayoutTemplate },
  { id: 'video', label: 'Video', hint: 'A short silent looping video', Icon: Video },
];

const PLACEMENTS: { id: AdPlacement; label: string }[] = [
  { id: 'both', label: 'Explore page + dashboards' },
  { id: 'explore', label: 'Explore page only' },
  { id: 'dashboard', label: 'Dashboards only' },
];

const QUICK_LINKS = [
  { label: 'Publish page', url: '/publish' },
  { label: 'Sign up', url: '/signup' },
  { label: 'Explore', url: '/' },
  { label: 'About', url: '/about' },
];

const EMPTY: AdInput = {
  type: 'text',
  title: '',
  body: '',
  imageUrl: '',
  videoUrl: '',
  linkUrl: '',
  buttonLabel: '',
  theme: 'red',
  placement: 'both',
  displaySeconds: 6,
  isActive: true,
  startsAt: undefined,
  endsAt: undefined,
  sortOrder: 0,
};

/** ISO time -> yyyy-mm-dd in local time, for <input type="date"> */
const toDateInput = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const fromDateInput = (v: string, endOfDay: boolean) =>
  v ? new Date(`${v}T${endOfDay ? '23:59:59' : '00:00:00'}`).toISOString() : undefined;

function statusOf(ad: Advertisement): { label: string; cls: string } {
  const now = Date.now();
  if (!ad.isActive) return { label: 'Paused', cls: 'bg-soil-100 text-soil-700' };
  if (ad.endsAt && new Date(ad.endsAt).getTime() < now) return { label: 'Ended', cls: 'bg-soil-100 text-soil-500' };
  if (ad.startsAt && new Date(ad.startsAt).getTime() > now) return { label: 'Scheduled', cls: 'bg-amber-100 text-amber-800' };
  return { label: 'Showing', cls: 'bg-emerald-100 text-emerald-800' };
}

/** Admin: create and manage the advertisements shown on the Explore page and dashboards. */
export const AdsPanel: React.FC = () => {
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [form, setForm] = useState<AdInput>(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [previewRound, setPreviewRound] = useState(0);
  const [toDelete, setToDelete] = useState<Advertisement | null>(null);

  const load = useCallback(async () => {
    try {
      setAds(await api.admin.ads());
    } catch (err: any) {
      setError(err.message || 'Could not load advertisements.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const set = <K extends keyof AdInput>(key: K, value: AdInput[K]) => setForm((f) => ({ ...f, [key]: value }));

  const run = async (action: () => Promise<Advertisement[]>, success: string) => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      setAds(await action());
      setNotice(success);
      return true;
    } catch (err: any) {
      setError(err.message || 'Action failed.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: AdInput = {
      ...form,
      title: form.title.trim(),
      body: form.body?.trim() || undefined,
      imageUrl: form.imageUrl?.trim() || undefined,
      videoUrl: form.videoUrl?.trim() || undefined,
      linkUrl: form.linkUrl.trim(),
      buttonLabel: form.buttonLabel?.trim() || undefined,
    };
    const ok = editingId
      ? await run(() => api.admin.updateAd(editingId, payload), `Saved "${payload.title}".`)
      : await run(() => api.admin.addAd(payload), `Created "${payload.title}".`);
    if (ok) {
      setForm(EMPTY);
      setEditingId(null);
    }
  };

  const startEdit = (ad: Advertisement) => {
    setEditingId(ad.id);
    setForm({
      type: ad.type,
      title: ad.title,
      body: ad.body ?? '',
      imageUrl: ad.imageUrl ?? '',
      videoUrl: ad.videoUrl ?? '',
      linkUrl: ad.linkUrl,
      buttonLabel: ad.buttonLabel ?? '',
      theme: ad.theme,
      placement: ad.placement,
      displaySeconds: ad.displaySeconds,
      isActive: ad.isActive ?? true,
      startsAt: ad.startsAt,
      endsAt: ad.endsAt,
      sortOrder: ad.sortOrder ?? 0,
    });
    setError(null);
    setNotice(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const needsImage = form.type === 'image' || form.type === 'card';
  const previewAd: Advertisement = {
    ...form,
    id: 'preview',
    title: form.title || 'Your headline here',
    body: form.body || (form.type === 'image' ? '' : 'Your message appears here.'),
  };
  const previewReady =
    form.type === 'text' || (needsImage && !!form.imageUrl?.trim()) || (form.type === 'video' && !!form.videoUrl?.trim());

  return (
    <div className="space-y-6 animate-in fade-in">
      {error && (
        <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">{notice}</div>
      )}

      <form onSubmit={submit} className="bg-white border border-soil-200 rounded-2xl p-6 shadow-subtle space-y-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-soil-900 font-display flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-soil-500" />
            {editingId ? 'Edit Advertisement' : 'New Advertisement'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY);
              }}
              className="text-xs font-semibold text-soil-600 hover:text-soil-900"
            >
              Cancel editing
            </button>
          )}
        </div>
        <p className="text-xs text-soil-500 -mt-3">
          Ads appear at the bottom of the Explore page and dashboards, one at a time. Each blinks for 2 seconds when it
          appears. Clicking one opens its link.
        </p>

        {/* Type */}
        <div>
          <span className={labelCls}>Ad type</span>
          <div role="radiogroup" className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {TYPES.map(({ id, label, hint, Icon }) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={form.type === id}
                onClick={() => set('type', id)}
                className={`text-left p-3 rounded-xl border-2 transition-colors ${
                  form.type === id ? 'border-sky-500 bg-sky-50/60' : 'border-soil-200 hover:border-soil-300'
                }`}
              >
                <Icon className={`w-4 h-4 mb-1 ${form.type === id ? 'text-sky-600' : 'text-soil-500'}`} />
                <span className="block text-xs font-bold text-soil-900">{label}</span>
                <span className="block text-[10px] text-soil-500 leading-snug">{hint}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="ad-title" className={labelCls}>
              Title *
            </label>
            <input id="ad-title" maxLength={150} value={form.title} onChange={(e) => set('title', e.target.value)} className={inputCls} placeholder="e.g. Hackathon 2027: registrations open" />
          </div>
          <div>
            <label htmlFor="ad-button" className={labelCls}>
              Button text
            </label>
            <input id="ad-button" maxLength={40} value={form.buttonLabel ?? ''} onChange={(e) => set('buttonLabel', e.target.value)} className={inputCls} placeholder="Learn more" disabled={form.type === 'image'} />
          </div>
        </div>

        {form.type !== 'image' && (
          <div>
            <label htmlFor="ad-body" className={labelCls}>
              Message {form.type === 'text' && '*'}
            </label>
            <textarea id="ad-body" rows={2} maxLength={1000} value={form.body ?? ''} onChange={(e) => set('body', e.target.value)} className={`${inputCls} resize-y`} placeholder="A short line people will read" />
          </div>
        )}

        {(needsImage || form.type === 'video') && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {form.type === 'video' && (
              <div>
                <label htmlFor="ad-video" className={labelCls}>
                  Video link * (.mp4 or .webm)
                </label>
                <input id="ad-video" type="url" value={form.videoUrl ?? ''} onChange={(e) => set('videoUrl', e.target.value)} className={inputCls} placeholder="https://…/promo.mp4" />
                <p className="text-[10px] text-soil-500 mt-1">A direct video file link. Google Drive videos cannot play inside an ad.</p>
              </div>
            )}
            <div>
              <label htmlFor="ad-image" className={labelCls}>
                {form.type === 'video' ? 'Cover picture link (optional)' : 'Picture link *'}
              </label>
              <input id="ad-image" type="url" value={form.imageUrl ?? ''} onChange={(e) => set('imageUrl', e.target.value)} className={inputCls} placeholder="https://…/banner.jpg or a Google Drive link" />
              <p className="text-[10px] text-soil-500 mt-1">
                A direct picture link, or a Google Drive link to a picture shared as “Anyone with the link”.
                {form.type === 'image' && ' Best size: wide, about 1500 × 300 pixels.'}
              </p>
              {form.imageUrl?.trim() && <PictureCheck url={form.imageUrl} />}
            </div>
          </div>
        )}

        <div>
          <label htmlFor="ad-link" className={labelCls}>
            Opens when clicked *
          </label>
          <input id="ad-link" value={form.linkUrl} onChange={(e) => set('linkUrl', e.target.value)} className={`${inputCls} font-mono`} placeholder="/publish or https://example.com/event" />
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            {QUICK_LINKS.map((q) => (
              <button key={q.url} type="button" onClick={() => set('linkUrl', q.url)} className="px-2 py-0.5 rounded-md bg-soil-100 hover:bg-soil-200 text-[10px] font-semibold text-soil-700">
                {q.label}
              </button>
            ))}
          </div>
          <p className="text-[10px] text-soil-500 mt-1">A page of this site starts with / and opens in place. A full https:// address opens in a new tab.</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {form.type === 'text' && (
            <div>
              <label htmlFor="ad-theme" className={labelCls}>
                Colour
              </label>
              <select id="ad-theme" value={form.theme} onChange={(e) => set('theme', e.target.value as AdTheme)} className={inputCls}>
                {(Object.keys(AD_THEMES) as AdTheme[]).map((t) => (
                  <option key={t} value={t}>
                    {AD_THEMES[t].label}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className={form.type === 'text' ? '' : 'col-span-2 md:col-span-1'}>
            <label htmlFor="ad-place" className={labelCls}>
              Show on
            </label>
            <select id="ad-place" value={form.placement} onChange={(e) => set('placement', e.target.value as AdPlacement)} className={inputCls}>
              {PLACEMENTS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ad-seconds" className={labelCls}>
              Seconds on screen
            </label>
            <input id="ad-seconds" type="number" min={3} max={60} value={form.displaySeconds} onChange={(e) => set('displaySeconds', Number(e.target.value))} className={inputCls} />
          </div>
          <div>
            <label htmlFor="ad-order" className={labelCls}>
              Order
            </label>
            <input id="ad-order" type="number" value={form.sortOrder ?? 0} onChange={(e) => set('sortOrder', Number(e.target.value))} className={inputCls} title="Lower numbers show first" />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 items-end">
          <div>
            <label htmlFor="ad-start" className={labelCls}>
              Start date
            </label>
            <input id="ad-start" type="date" value={toDateInput(form.startsAt)} onChange={(e) => set('startsAt', fromDateInput(e.target.value, false))} className={inputCls} />
          </div>
          <div>
            <label htmlFor="ad-end" className={labelCls}>
              End date
            </label>
            <input id="ad-end" type="date" value={toDateInput(form.endsAt)} onChange={(e) => set('endsAt', fromDateInput(e.target.value, true))} className={inputCls} />
          </div>
          <label className="col-span-2 flex items-center gap-2 text-xs font-semibold text-soil-800 pb-2.5">
            <input type="checkbox" checked={form.isActive ?? true} onChange={(e) => set('isActive', e.target.checked)} className="w-4 h-4 accent-sky-600" />
            Active (leave dates empty to show it until you pause it)
          </label>
        </div>

        {/* Live preview */}
        <div className="rounded-xl bg-[#FAFAFA] border border-dashed border-soil-300 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className={labelCls}>Preview</span>
            <button type="button" onClick={() => setPreviewRound((r) => r + 1)} className="text-[11px] font-semibold text-sky-700 hover:underline">
              Replay blink
            </button>
          </div>
          {previewReady ? (
            <div key={previewRound} className="rounded-2xl motion-safe:animate-ad-blink">
              <AdView ad={previewAd} />
            </div>
          ) : (
            <p className="text-xs text-soil-500 py-6 text-center">Add the {form.type === 'video' ? 'video' : 'picture'} link to see the preview.</p>
          )}
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={busy} className="px-6 py-2.5 rounded-lg bg-sky-600 text-cream-100 text-sm font-bold hover:bg-sky-700 shadow-sm disabled:opacity-60">
            {busy ? 'Saving…' : editingId ? 'Save Changes' : 'Create Advertisement'}
          </button>
        </div>
      </form>

      {/* List */}
      <div className="bg-white border border-soil-200 rounded-2xl shadow-subtle overflow-hidden">
        <div className="px-6 py-4 border-b border-soil-100">
          <h3 className="text-sm font-bold uppercase tracking-wider text-soil-900 font-display">Advertisements ({ads.length})</h3>
        </div>
        {ads.length === 0 ? (
          <p className="p-8 text-center text-xs text-soil-500">No advertisements yet.</p>
        ) : (
          <ul className="divide-y divide-soil-100">
            {ads.map((ad) => {
              const status = statusOf(ad);
              return (
                <li key={ad.id} className="p-4 sm:px-6 flex flex-col lg:flex-row gap-4 lg:items-center">
                  <div className="lg:w-80 shrink-0 pointer-events-none">
                    <AdView ad={ad} className="scale-[0.98]" />
                  </div>
                  <div className="flex-1 min-w-0 text-xs space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${status.cls}`}>{status.label}</span>
                      <span className="text-soil-500">{TYPES.find((t) => t.id === ad.type)?.label}</span>
                      <span className="text-soil-400">·</span>
                      <span className="text-soil-500">{PLACEMENTS.find((p) => p.id === ad.placement)?.label}</span>
                    </div>
                    <p className="font-bold text-soil-900 truncate">{ad.title}</p>
                    <p className="font-mono text-[11px] text-soil-500 truncate">{ad.linkUrl}</p>
                    <p className="text-soil-500 flex items-center gap-1">
                      <MousePointerClick className="w-3.5 h-3.5" /> {ad.clicks ?? 0} clicks · {ad.displaySeconds}s on screen
                      {(ad.startsAt || ad.endsAt) && (
                        <span>
                          {' '}
                          · {ad.startsAt ? new Date(ad.startsAt).toLocaleDateString() : 'now'} – {ad.endsAt ? new Date(ad.endsAt).toLocaleDateString() : 'no end'}
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      onClick={() => run(() => api.admin.setAdActive(ad.id, !ad.isActive), ad.isActive ? `Paused "${ad.title}".` : `Resumed "${ad.title}".`)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-soil-200 text-xs font-semibold text-soil-700 hover:bg-soil-50"
                    >
                      {ad.isActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      {ad.isActive ? 'Pause' : 'Resume'}
                    </button>
                    <button onClick={() => startEdit(ad)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-soil-200 text-xs font-semibold text-soil-700 hover:bg-soil-50">
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button onClick={() => setToDelete(ad)} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50" aria-label={`Delete ${ad.title}`}>
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={!!toDelete}
        title="Delete advertisement?"
        message={toDelete ? `"${toDelete.title}" will be removed from every page. This cannot be undone.` : ''}
        confirmLabel="Delete"
        danger
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          const ad = toDelete!;
          setToDelete(null);
          await run(() => api.admin.removeAd(ad.id), `Deleted "${ad.title}".`);
          if (editingId === ad.id) {
            setEditingId(null);
            setForm(EMPTY);
          }
        }}
      />
    </div>
  );
};
