import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Share2,
  X,
  MessageCircle,
  Send,
  Twitter,
  Linkedin,
  Facebook,
  Mail,
  Link2,
  Smartphone,
  Users,
  ArrowLeft,
  Search,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { UserSummary } from '../../types';
import { api } from '../../services/api';

interface ShareMenuProps {
  projectId: string;
  title: string;
  /** Show "Send to connections" (innovators, published innovations) */
  canShareToCircle: boolean;
  className?: string;
}

/** The apps a link can be sent to, each opened in a new tab with the link filled in */
const APPS: { name: string; icon: React.ElementType; colour: string; href: (url: string, text: string) => string }[] = [
  { name: 'WhatsApp', icon: MessageCircle, colour: 'bg-[#25D366]', href: (u, t) => `https://wa.me/?text=${encodeURIComponent(`${t} ${u}`)}` },
  { name: 'Telegram', icon: Send, colour: 'bg-[#229ED9]', href: (u, t) => `https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(t)}` },
  { name: 'X', icon: Twitter, colour: 'bg-black', href: (u, t) => `https://twitter.com/intent/tweet?url=${encodeURIComponent(u)}&text=${encodeURIComponent(t)}` },
  { name: 'LinkedIn', icon: Linkedin, colour: 'bg-[#0A66C2]', href: (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}` },
  { name: 'Facebook', icon: Facebook, colour: 'bg-[#1877F2]', href: (u) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}` },
  { name: 'Email', icon: Mail, colour: 'bg-soil-700', href: (u, t) => `mailto:?subject=${encodeURIComponent(t)}&body=${encodeURIComponent(`${t}\n\n${u}`)}` },
];

export const ShareMenu: React.FC<ShareMenuProps> = ({ projectId, title, canShareToCircle, className = '' }) => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  // "Send to connections" picker
  const [picking, setPicking] = useState(false);
  const [people, setPeople] = useState<UserSummary[] | null>(null);
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [note, setNote] = useState('');
  const [sendState, setSendState] = useState<{ busy: boolean; message?: string; error?: boolean }>({ busy: false });
  const closeRef = useRef<HTMLButtonElement>(null);

  const url = `${window.location.origin}/project/${encodeURIComponent(projectId)}`;
  const text = `Check out "${title}" on ProjectX`;
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt('Copy this link:', url);
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const nativeShare = async () => {
    try {
      await navigator.share({ title, text, url });
      setOpen(false);
    } catch {
      // The person closed the share sheet
    }
  };

  const openPicker = () => {
    setPicking(true);
    setSendState({ busy: false });
    if (people === null) {
      api.connections
        .overview()
        .then((o) => setPeople(o.connections))
        .catch(() => setPeople([]));
    }
  };

  const toggle = (id: string) =>
    setChosen((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const sendToChosen = async () => {
    if (!chosen.size) return;
    setSendState({ busy: true });
    try {
      const { sentTo } = await api.projects.sendTo(projectId, [...chosen], note.trim());
      setSendState({ busy: false, message: `Sent to ${sentTo} ${sentTo === 1 ? 'innovator' : 'innovators'}. It's in their chat.` });
      setChosen(new Set());
      setNote('');
    } catch (err) {
      setSendState({ busy: false, error: true, message: err instanceof Error ? err.message : 'Could not send. Please try again.' });
    }
  };

  const q = search.trim().toLowerCase();
  const shown = (people ?? []).filter((p) => !q || `${p.name} ${p.college} ${p.department}`.toLowerCase().includes(q));
  const allShownChosen = shown.length > 0 && shown.every((p) => chosen.has(p.id));

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setPicking(false);
          setSendState({ busy: false });
          setOpen(true);
        }}
        className={className}
        title="Share this innovation"
      >
        <Share2 className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Share</span>
      </button>

      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/40 animate-fade-in"
            onClick={() => setOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="share-title"
              className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="min-w-0">
                  <h2 id="share-title" className="text-base font-bold text-soil-950 font-display">
                    Share innovation
                  </h2>
                  <p className="text-xs text-soil-500 truncate">{title}</p>
                </div>
                <button
                  ref={closeRef}
                  type="button"
                  onClick={() => setOpen(false)}
                  className="p-1.5 rounded-lg text-soil-500 hover:bg-soil-100"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {canShareToCircle && (
                <button
                  type="button"
                  onClick={openPicker}
                  className="w-full mb-4 flex items-center gap-3 p-3 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-left"
                >
                  <span className="w-9 h-9 rounded-full bg-sky-600 text-white flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-sky-900">Send to my connections</span>
                    <span className="block text-xs text-sky-800/80">Choose innovators from your circle; it arrives in their chat</span>
                  </span>
                </button>
              )}

              {picking ? (
                <div>
                  <button
                    type="button"
                    onClick={() => setPicking(false)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-soil-600 hover:text-soil-900 mb-3"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Other ways to share
                  </button>

                  {people === null && <p className="text-sm text-soil-500 py-6 text-center">Loading your connections…</p>}
                  {people?.length === 0 && (
                    <div className="text-center py-6">
                      <p className="text-sm text-soil-600 mb-3">You have no connections yet.</p>
                      <Link
                        to="/circle?tab=suggestions"
                        onClick={() => setOpen(false)}
                        className="inline-flex px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
                      >
                        Find innovators
                      </Link>
                    </div>
                  )}
                  {people && people.length > 0 && (
                    <>
                      <div className="flex items-center gap-2 mb-2">
                        <div className="relative flex-1">
                          <Search className="w-4 h-4 text-soil-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search connections"
                            aria-label="Search connections"
                            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-soil-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={!shown.length}
                          onClick={() =>
                            setChosen((cur) => {
                              const next = new Set(cur);
                              shown.forEach((p) => (allShownChosen ? next.delete(p.id) : next.add(p.id)));
                              return next;
                            })
                          }
                          className="px-3 py-2 rounded-lg border border-soil-200 text-xs font-semibold text-soil-700 hover:bg-soil-50 whitespace-nowrap disabled:opacity-50"
                        >
                          {allShownChosen ? 'Clear' : 'Select all'}
                        </button>
                      </div>
                      <ul className="max-h-56 overflow-y-auto -mx-1 px-1 mb-3 divide-y divide-soil-100 border border-soil-100 rounded-xl">
                        {shown.map((p) => (
                          <li key={p.id}>
                            <label className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-soil-50">
                              <input
                                type="checkbox"
                                checked={chosen.has(p.id)}
                                onChange={() => toggle(p.id)}
                                className="w-4 h-4 accent-sky-600"
                              />
                              <img src={p.avatarUrl || '/avatars/innovators/01.svg'} alt="" className="w-8 h-8 rounded-full border border-soil-200" />
                              <span className="min-w-0">
                                <span className="block text-sm font-semibold text-soil-900 truncate">{p.name}</span>
                                <span className="block text-[11px] text-soil-500 truncate">{p.department || p.college}</span>
                              </span>
                            </label>
                          </li>
                        ))}
                        {!shown.length && <li className="px-3 py-4 text-xs text-soil-500 text-center">No one matches “{search}”.</li>}
                      </ul>
                      <label htmlFor="send-note" className="sr-only">Add a note</label>
                      <input
                        id="send-note"
                        value={note}
                        maxLength={500}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Add a note (optional)"
                        className="w-full px-3 py-2 text-sm bg-white border border-soil-200 rounded-lg mb-3 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                      />
                      {sendState.message && (
                        <p role="status" className={`text-xs mb-2 ${sendState.error ? 'text-red-600' : 'text-emerald-700'}`}>
                          {sendState.message}
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={sendToChosen}
                        disabled={!chosen.size || sendState.busy}
                        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-50"
                      >
                        <Send className="w-4 h-4" />
                        {sendState.busy ? 'Sending…' : chosen.size ? `Send to ${chosen.size} ${chosen.size === 1 ? 'innovator' : 'innovators'}` : 'Choose innovators'}
                      </button>
                    </>
                  )}
                </div>
              ) : (
              <>
              <div className="grid grid-cols-4 gap-3 mb-4">
                {APPS.map((app) => (
                  <a
                    key={app.name}
                    href={app.href(url, text)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center gap-1.5 text-[11px] font-medium text-soil-700 hover:text-soil-950"
                  >
                    <span className={`w-11 h-11 rounded-full ${app.colour} text-white flex items-center justify-center`}>
                      <app.icon className="w-5 h-5" />
                    </span>
                    {app.name}
                  </a>
                ))}
                {canNativeShare && (
                  <button
                    type="button"
                    onClick={nativeShare}
                    className="flex flex-col items-center gap-1.5 text-[11px] font-medium text-soil-700 hover:text-soil-950"
                  >
                    <span className="w-11 h-11 rounded-full bg-soil-200 text-soil-800 flex items-center justify-center">
                      <Smartphone className="w-5 h-5" />
                    </span>
                    More apps
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 p-1.5 pl-3 rounded-xl border border-soil-200 bg-soil-50">
                <Link2 className="w-4 h-4 text-soil-400 shrink-0" />
                <input
                  readOnly
                  value={url}
                  onFocus={(e) => e.currentTarget.select()}
                  className="flex-1 min-w-0 bg-transparent text-xs text-soil-700 outline-none"
                  aria-label="Link to this innovation"
                />
                <button
                  type="button"
                  onClick={copy}
                  className="px-3 py-1.5 rounded-lg bg-soil-900 text-white text-xs font-semibold hover:bg-soil-800 shrink-0"
                >
                  {copied ? 'Copied!' : 'Copy link'}
                </button>
              </div>
              </>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};
