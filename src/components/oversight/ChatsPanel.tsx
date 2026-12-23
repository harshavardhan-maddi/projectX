import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, Search, ArrowLeft, Eye, RefreshCw } from 'lucide-react';
import { api } from '../../services/api';
import { MessageList, mergeMessages } from '../../pages/ChatPage';
import type { ChatMessage, OversightConversation } from '../../types';

const LIST_MS = 15_000;
const THREAD_MS = 5_000;

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/**
 * Read-only view of innovators' chats for college, department and admin logins.
 * The server limits it to the login's own college or department (admin: all).
 */
export const ChatsPanel: React.FC<{ scopeLabel: string }> = ({ scopeLabel }) => {
  const [list, setList] = useState<OversightConversation[] | null>(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<OversightConversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const messagesRef = useRef<ChatMessage[] | null>(null);
  messagesRef.current = messages;

  const loadList = useCallback(() => {
    api.oversight
      .chats()
      .then((l) => {
        setList(l);
        setError('');
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load chats.'));
  }, []);

  useEffect(() => {
    loadList();
    const t = setInterval(() => document.visibilityState === 'visible' && loadList(), LIST_MS);
    return () => clearInterval(t);
  }, [loadList]);

  // The open chat, kept up to date
  useEffect(() => {
    setMessages(null);
    if (!open) return;
    const { a, b } = open;
    let cancelled = false;
    api.oversight
      .chat(a.id, b.id)
      .then((r) => !cancelled && setMessages(r.messages))
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : 'Could not open this chat.'));
    const t = setInterval(() => {
      const cur = messagesRef.current;
      if (!cur || document.visibilityState !== 'visible') return;
      const after = cur.length ? cur[cur.length - 1].seq : 0;
      api.oversight
        .chat(a.id, b.id, after)
        .then((r) => !cancelled && setMessages((m) => (m ? mergeMessages(m, r.messages) : m)))
        .catch(() => undefined);
    }, THREAD_MS);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [open]);

  const q = search.trim().toLowerCase();
  const shown = (list ?? []).filter(
    (c) => !q || `${c.a.name} ${c.b.name} ${c.a.department} ${c.b.department}`.toLowerCase().includes(q),
  );

  return (
    <div className="bg-white border border-soil-200 rounded-2xl shadow-subtle overflow-hidden">
      <div className="px-5 py-4 border-b border-soil-200 flex flex-wrap items-center gap-3">
        <MessageCircle className="w-5 h-5 text-sky-600" />
        <div>
          <h2 className="text-lg font-bold text-soil-950 font-display">Innovator chats</h2>
          <p className="text-xs text-soil-500 flex items-center gap-1">
            <Eye className="w-3.5 h-3.5" />
            Read-only. {scopeLabel} Opening a chat is recorded in the activity log.
          </p>
        </div>
        <button
          type="button"
          onClick={loadList}
          className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-soil-200 text-xs font-semibold text-soil-700 hover:bg-soil-50"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {error && <p className="px-5 py-3 text-sm text-red-600 border-b border-soil-100">{error}</p>}

      <div className="md:flex md:h-[34rem]">
        {/* Conversations */}
        <div className={`${open ? 'hidden md:flex' : 'flex'} md:w-80 md:border-r border-soil-200 flex-col min-h-0`}>
          <div className="p-3 border-b border-soil-100">
            <div className="relative">
              <Search className="w-4 h-4 text-soil-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by innovator or department"
                aria-label="Search chats"
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-soil-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              />
            </div>
          </div>
          <ul className="flex-1 overflow-y-auto max-h-[28rem] md:max-h-none">
            {list === null && !error && <li className="p-4 text-sm text-soil-500">Loading…</li>}
            {list?.length === 0 && <li className="p-6 text-sm text-soil-500 text-center">No chats yet.</li>}
            {shown.map((c) => {
              const key = `${c.a.id}|${c.b.id}`;
              const active = open && `${open.a.id}|${open.b.id}` === key;
              return (
                <li key={key}>
                  <button
                    type="button"
                    onClick={() => setOpen(c)}
                    className={`w-full text-left px-4 py-3 border-b border-soil-100 hover:bg-soil-50 ${active ? 'bg-sky-50 hover:bg-sky-50' : ''}`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex -space-x-2 shrink-0">
                        <img src={c.a.avatarUrl || '/avatars/innovators/01.svg'} alt="" className="w-7 h-7 rounded-full border-2 border-white bg-soil-100" />
                        <img src={c.b.avatarUrl || '/avatars/innovators/01.svg'} alt="" className="w-7 h-7 rounded-full border-2 border-white bg-soil-100" />
                      </span>
                      <span className="text-sm font-semibold text-soil-900 truncate">
                        {c.a.name} &amp; {c.b.name}
                      </span>
                    </div>
                    <p className="text-xs text-soil-500 truncate mt-1">{c.lastBody}</p>
                    <p className="text-[10px] text-soil-400 mt-0.5">
                      {c.messageCount} {c.messageCount === 1 ? 'message' : 'messages'} · {when(c.lastAt)}
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* The open chat */}
        <div className={`${open ? 'flex' : 'hidden md:flex'} flex-1 flex-col min-w-0 min-h-0 bg-[#F7F7F5]`}>
          {!open ? (
            <div className="flex-1 flex items-center justify-center p-8 text-sm text-soil-500">Choose a chat to read it.</div>
          ) : (
            <>
              <div className="px-4 py-2.5 bg-white border-b border-soil-200 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(null)}
                  className="md:hidden p-1.5 -ml-1 rounded-lg text-soil-600 hover:bg-soil-100"
                  aria-label="Back to chats"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <p className="text-sm font-semibold text-soil-900 truncate">
                  <Link to={`/profile/${open.a.id}`} className="hover:text-sky-700">{open.a.name}</Link>
                  <span className="text-soil-400"> ({open.a.department || open.a.college})</span>
                  {' & '}
                  <Link to={`/profile/${open.b.id}`} className="hover:text-sky-700">{open.b.name}</Link>
                  <span className="text-soil-400"> ({open.b.department || open.b.college})</span>
                </p>
              </div>
              <div className="flex-1 overflow-y-auto px-4 py-4 max-h-[28rem] md:max-h-none">
                {messages === null ? (
                  <p className="text-sm text-soil-500 text-center">Loading…</p>
                ) : messages.length === 0 ? (
                  <p className="text-sm text-soil-500 text-center">No messages.</p>
                ) : (
                  <MessageList
                    messages={messages}
                    rightId={open.b.id}
                    nameOf={(id) => (id === open.a.id ? open.a.name : open.b.name)}
                  />
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
