import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { Sparkles, X, Send, RotateCcw, ShieldAlert, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useProjects } from '../../context/ProjectContext';
import { api, ApiError, type SarvaReply } from '../../services/api';

type Item =
  | { kind: 'user'; text: string }
  | { kind: 'sarva'; text: string; choices?: { label: string; message: string }[] }
  | { kind: 'error'; text: string }
  | { kind: 'pending'; actions: NonNullable<SarvaReply['pending']>['actions']; answer?: 'approved' | 'declined' };

const STORE = 'px-sarva';

const SUGGESTIONS = {
  student: [
    'Show me the most starred innovations',
    'Innovations from my college',
    'Innovators from my department',
    'How do I publish?',
  ],
  admin: [
    'Stats',
    'Show suspended accounts',
    'Innovations under review',
    'Help',
  ],
};

// ---- Tiny, safe formatter for Sarva's replies: paragraphs, bullets, **bold**, [links](...) ----

function inline(text: string, key: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${key}-${i++}`;
    if (m[1]) out.push(<strong key={k}>{m[1]}</strong>);
    else {
      const [label, href] = [m[2], m[3]];
      if (/^\/(?!\/)/.test(href)) {
        out.push(<Link key={k} to={href} className="font-semibold text-sky-700 underline underline-offset-2 hover:text-sky-900">{label}</Link>);
      } else if (/^https?:\/\//i.test(href)) {
        out.push(<a key={k} href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-sky-700 underline underline-offset-2">{label}</a>);
      } else out.push(label);
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const Formatted: React.FC<{ text: string }> = ({ text }) => {
  const blocks: React.ReactNode[] = [];
  let bullets: string[] = [];
  const flush = (k: string) => {
    if (bullets.length) {
      blocks.push(
        <ul key={k} className="list-disc pl-5 space-y-1">
          {bullets.map((b, i) => <li key={i}>{inline(b, `${k}-${i}`)}</li>)}
        </ul>,
      );
      bullets = [];
    }
  };
  text.split('\n').forEach((raw, i) => {
    const line = raw.trimEnd();
    const bullet = line.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/);
    if (bullet) return void bullets.push(bullet[1]);
    flush(`u${i}`);
    if (!line.trim()) return;
    const heading = line.match(/^#{1,4}\s+(.*)$/);
    blocks.push(
      <p key={`p${i}`} className={heading ? 'font-bold' : ''}>
        {inline(heading ? heading[1] : line, `p${i}`)}
      </p>,
    );
  });
  flush('end');
  return <div className="space-y-2">{blocks}</div>;
};

// ---- The widget -------------------------------------------------------------------

export const SarvaWidget: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const { refreshProjects } = useProjects();
  const [available, setAvailable] = useState<{ ok: boolean; role: 'student' | 'admin' } | null>(null);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Only innovators and the admin get Sarva, and only once it's set up on the server
  useEffect(() => {
    setAvailable(null);
    if (!isAuthenticated) return;
    api.sarva
      .status()
      .then((s) => setAvailable(s.role ? { ok: s.available, role: s.role } : null))
      .catch(() => setAvailable(null));
  }, [isAuthenticated, user?.id]);

  // Keep the chat while moving around the site (this browser tab only)
  useEffect(() => {
    if (!user) return;
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORE) || 'null');
      if (saved?.userId === user.id) setItems(saved.items ?? []);
    } catch {
      // ignore a damaged entry
    }
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (user) sessionStorage.setItem(STORE, JSON.stringify({ userId: user.id, items: items.slice(-60) }));
  }, [items, user]);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [items, busy, open]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  if (!user || !available?.ok) return null;
  const firstName = user.name.split(' ')[0];
  const role = available.role;
  const waiting = items.some((i) => i.kind === 'pending' && !i.answer);

  const call = async (body: { message?: string; approve?: boolean }) => {
    setBusy(true);
    try {
      const r = await api.sarva.send(body);
      setItems((cur) => [
        ...cur,
        ...(r.reply ? [{ kind: 'sarva' as const, text: r.reply, choices: r.choices }] : []),
        ...(r.pending ? [{ kind: 'pending' as const, actions: r.pending.actions }] : []),
      ]);
      if (r.changed) refreshProjects().catch(() => undefined);
    } catch (err) {
      setItems((cur) => [...cur, { kind: 'error', text: err instanceof ApiError || err instanceof Error ? err.message : 'Something went wrong.' }]);
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  };

  /** `shown` is what appears in the chat when a button sends a ready-made command */
  const send = (text: string, shown?: string) => {
    const t = text.trim();
    if (!t || busy) return;
    // A new message while a change is waiting means "no" to that change
    setItems((cur) => [...cur.map((i) => (i.kind === 'pending' && !i.answer ? { ...i, answer: 'declined' as const } : i)), { kind: 'user', text: shown ?? t }]);
    setDraft('');
    call({ message: t });
  };

  const answer = (approve: boolean) => {
    if (busy) return;
    setItems((cur) => cur.map((i) => (i.kind === 'pending' && !i.answer ? { ...i, answer: approve ? 'approved' : 'declined' } : i)));
    call({ approve });
  };

  const reset = () => {
    setItems([]);
    setDraft('');
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed z-[60] right-4 bottom-20 md:bottom-6 md:right-6 flex items-center gap-2 pl-3 pr-4 py-3 rounded-full bg-sky-600 text-white shadow-lg hover:bg-sky-700 hover:shadow-xl transition-all"
          aria-label="Ask Sarva"
        >
          <Sparkles className="w-5 h-5" />
          <span className="text-sm font-bold">Ask Sarva</span>
        </button>
      )}

      {open &&
        createPortal(
          <div
            role="dialog"
            aria-label="Sarva assistant"
            className="fixed z-[95] inset-x-0 bottom-0 top-14 sm:inset-auto sm:right-6 sm:bottom-6 sm:w-[24rem] sm:h-[min(40rem,calc(100dvh-6rem))] bg-white sm:rounded-2xl rounded-t-2xl shadow-2xl border border-soil-200 flex flex-col overflow-hidden animate-fade-in"
          >
            {/* Header */}
            <div className="flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-sky-600 to-sky-700 text-white">
              <span className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-extrabold font-display leading-tight">Sarva</p>
                <p className="text-[11px] text-sky-100 leading-tight">
                  {role === 'admin' ? 'Admin assistant' : 'Your ProjectX guide'}
                </p>
              </div>
              <button type="button" onClick={reset} className="ml-auto p-1.5 rounded-lg hover:bg-white/15" title="New chat" aria-label="New chat">
                <RotateCcw className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-white/15" aria-label="Close Sarva">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-[#F7F7F5] text-sm">
              {/* Greeting with the signed-in person's name */}
              <div className="flex gap-2">
                <span className="w-7 h-7 rounded-full bg-sky-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles className="w-3.5 h-3.5" />
                </span>
                <div className="bg-white border border-soil-200 rounded-2xl rounded-tl-md px-3.5 py-2.5 text-soil-900 shadow-sm">
                  <p className="font-semibold">Namaste, {firstName}! 👋</p>
                  <p className="mt-1 text-soil-700">
                    {role === 'admin'
                      ? "I'm Sarva. Tell me what to do, like \"suspend Ravi Kumar\" or \"change login of JNTU CSE to JNTUCSE2\". I'll always ask you to confirm before changing anything. Type \"help\" for all commands."
                      : "I'm Sarva, your guide to ProjectX. Ask me about innovations, technologies, categories or innovators, or how to use the site. Type \"help\" for ideas."}
                  </p>
                </div>
              </div>

              {items.length === 0 && (
                <div className="flex flex-wrap gap-2 pl-9">
                  {SUGGESTIONS[role].map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => send(sug)}
                      className="text-xs px-3 py-1.5 rounded-full border border-sky-200 bg-white text-sky-800 hover:bg-sky-50"
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              )}

              {items.map((item, idx) => {
                if (item.kind === 'user') {
                  return (
                    <div key={idx} className="flex justify-end">
                      <p className="max-w-[85%] bg-sky-600 text-white rounded-2xl rounded-br-md px-3.5 py-2 whitespace-pre-wrap break-words">{item.text}</p>
                    </div>
                  );
                }
                if (item.kind === 'error') {
                  return (
                    <p key={idx} role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                      {item.text}
                    </p>
                  );
                }
                if (item.kind === 'pending') {
                  const danger = item.actions.some((a) => a.danger);
                  return (
                    <div key={idx} className={`ml-9 rounded-2xl border p-3 ${danger ? 'border-red-200 bg-red-50' : 'border-amber-200 bg-amber-50'}`}>
                      <p className={`flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${danger ? 'text-red-700' : 'text-amber-800'}`}>
                        <ShieldAlert className="w-4 h-4" />
                        {item.actions.length === 1 ? 'Confirm this change' : `Confirm these ${item.actions.length} changes`}
                      </p>
                      <ul className="mt-2 space-y-1.5 text-soil-900">
                        {item.actions.map((a, i) => (
                          <li key={i} className="flex gap-2">
                            <span aria-hidden>•</span>
                            <span>{a.summary}</span>
                          </li>
                        ))}
                      </ul>
                      {item.answer ? (
                        <p className={`mt-2.5 text-xs font-semibold ${item.answer === 'approved' ? 'text-emerald-700' : 'text-soil-500'}`}>
                          {item.answer === 'approved' ? '✓ Confirmed' : 'Cancelled'}
                        </p>
                      ) : (
                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => answer(true)}
                            className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-white text-sm font-semibold disabled:opacity-50 ${
                              danger ? 'bg-red-600 hover:bg-red-700' : 'bg-sky-600 hover:bg-sky-700'
                            }`}
                          >
                            <Check className="w-4 h-4" />
                            Confirm
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => answer(false)}
                            className="flex-1 py-2 rounded-lg border border-soil-300 bg-white text-soil-800 text-sm font-semibold hover:bg-soil-50 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  );
                }
                return (
                  <div key={idx} className="flex gap-2">
                    <span className="w-7 h-7 rounded-full bg-sky-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                      <Sparkles className="w-3.5 h-3.5" />
                    </span>
                    <div className="max-w-[85%] min-w-0">
                      <div className="bg-white border border-soil-200 rounded-2xl rounded-tl-md px-3.5 py-2.5 text-soil-900 shadow-sm break-words">
                        <Formatted text={item.text} />
                      </div>
                      {item.choices && item.choices.length > 0 && idx === items.length - 1 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {item.choices.map((c) => (
                            <button
                              key={c.message}
                              type="button"
                              disabled={busy}
                              onClick={() => send(c.message, c.label)}
                              className="text-xs text-left px-3 py-1.5 rounded-full border border-sky-200 bg-white text-sky-800 hover:bg-sky-50 disabled:opacity-50"
                            >
                              {c.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {busy && (
                <div className="flex gap-2 items-center pl-9 text-xs text-soil-500" aria-live="polite">
                  <span className="flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-bounce [animation-delay:150ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-bounce [animation-delay:300ms]" />
                  </span>
                  Sarva is looking…
                </div>
              )}
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(draft);
              }}
              className="p-3 border-t border-soil-200 bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            >
              {waiting && <p className="text-[11px] text-amber-800 mb-1.5">Confirm or cancel above. A new message cancels the change.</p>}
              <div className="flex items-end gap-2">
                <label htmlFor="sarva-input" className="sr-only">Message Sarva</label>
                <textarea
                  id="sarva-input"
                  ref={inputRef}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value.slice(0, 4000))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      send(draft);
                    }
                  }}
                  rows={1}
                  placeholder={role === 'admin' ? 'e.g. suspend Ravi Kumar' : 'e.g. IoT innovations using Arduino'}
                  className="flex-1 max-h-28 min-h-[2.5rem] resize-none rounded-2xl border border-soil-200 bg-[#FAFAFA] px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500"
                  style={{ height: `${Math.min(5, Math.max(1, draft.split('\n').length)) * 1.4 + 1.1}rem` }}
                />
                <button
                  type="submit"
                  disabled={busy || !draft.trim()}
                  className="w-10 h-10 rounded-full bg-sky-600 text-white flex items-center justify-center hover:bg-sky-700 disabled:opacity-40 shrink-0"
                  aria-label="Send"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>,
          document.body,
        )}

    </>
  );
};
