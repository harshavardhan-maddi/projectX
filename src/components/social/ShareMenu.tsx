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
  Check,
} from 'lucide-react';
import { api } from '../../services/api';

interface ShareMenuProps {
  projectId: string;
  title: string;
  /** Show "Share with my circle" (innovators, published innovations) */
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
  const [circle, setCircle] = useState<{ busy: boolean; message?: string; error?: boolean }>({ busy: false });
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

  const shareToCircle = async () => {
    setCircle({ busy: true });
    try {
      const { sharedWith } = await api.projects.shareWithCircle(projectId);
      setCircle({ busy: false, message: `Shared with ${sharedWith} ${sharedWith === 1 ? 'connection' : 'connections'}.` });
    } catch (err) {
      setCircle({ busy: false, error: true, message: err instanceof Error ? err.message : 'Could not share. Please try again.' });
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setCircle({ busy: false });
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
                <div className="mb-4">
                  <button
                    type="button"
                    onClick={shareToCircle}
                    disabled={circle.busy || (!!circle.message && !circle.error)}
                    className="w-full flex items-center gap-3 p-3 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 disabled:opacity-70 text-left"
                  >
                    <span className="w-9 h-9 rounded-full bg-sky-600 text-white flex items-center justify-center shrink-0">
                      {circle.message && !circle.error ? <Check className="w-4 h-4" /> : <Users className="w-4 h-4" />}
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-sky-900">
                        {circle.busy ? 'Sharing…' : 'Share with my circle'}
                      </span>
                      <span className="block text-xs text-sky-800/80">Notify everyone you are connected with</span>
                    </span>
                  </button>
                  {circle.message && (
                    <p role="status" className={`text-xs mt-1.5 ${circle.error ? 'text-red-600' : 'text-emerald-700'}`}>
                      {circle.message}
                    </p>
                  )}
                </div>
              )}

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
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};
