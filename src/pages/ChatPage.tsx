import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, MessageCircle, Send, Eye, Lightbulb, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLive, useOnChange } from '../context/LiveContext';
import { api } from '../services/api';
import { LegoEmptyState } from '../components/lego/LegoEmptyState';
import { CircleShell } from '../components/social/CircleShell';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import type { ChatConversation, ChatMessage, ChatThread } from '../types';

const MAX = 2000;

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

function dayLabel(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function shortTime(iso: string): string {
  const d = new Date(iso);
  return d.toDateString() === new Date().toDateString()
    ? timeOf(iso)
    : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

/** Adds new messages to a list, skipping ones it already has, in seq order */
export function mergeMessages(list: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  if (!incoming.length) return list;
  const seen = new Set(list.map((m) => m.id));
  const fresh = incoming.filter((m) => !seen.has(m.id));
  return fresh.length ? [...list, ...fresh].sort((a, b) => a.seq - b.seq) : list;
}

/** The message bubbles of one chat, grouped by day. Also used read-only by staff. */
export const MessageList: React.FC<{
  messages: ChatMessage[];
  /** Whose messages go on the right */
  rightId: string;
  nameOf?: (id: string) => string;
  /** Lets the person delete their own messages: tap one, then Delete */
  onDelete?: (m: ChatMessage) => void;
}> = ({ messages, rightId, nameOf, onDelete }) => {
  const [picked, setPicked] = useState<string | null>(null);
  let lastDay = '';
  return (
    <ol className="space-y-1.5">
      {messages.map((m, i) => {
        const day = dayLabel(m.createdAt);
        const showDay = day !== lastDay;
        lastDay = day;
        const mine = m.senderId === rightId;
        const firstOfRun = showDay || messages[i - 1]?.senderId !== m.senderId;
        return (
          <li key={m.id}>
            {showDay && (
              <div className="flex justify-center my-3">
                <span className="text-[11px] font-semibold text-soil-500 bg-soil-100 rounded-full px-3 py-0.5">{day}</span>
              </div>
            )}
            {nameOf && firstOfRun && (
              <p className={`text-[11px] font-semibold text-soil-500 mt-2 mb-0.5 ${mine ? 'text-right' : ''}`}>{nameOf(m.senderId)}</p>
            )}
            <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div
                onClick={
                  onDelete && mine
                    ? (e) => {
                        if ((e.target as HTMLElement).closest('a')) return; // the innovation link still opens
                        setPicked((p) => (p === m.id ? null : m.id));
                      }
                    : undefined
                }
                className={`max-w-[85%] sm:max-w-[70%] rounded-2xl px-3.5 py-2 shadow-sm ${
                  mine ? 'bg-sky-600 text-white rounded-br-md' : 'bg-white border border-soil-200 text-soil-900 rounded-bl-md'
                } ${onDelete && mine ? 'cursor-pointer select-none' : ''} ${picked === m.id ? 'ring-2 ring-sky-300 ring-offset-1' : ''}`}
              >
                {m.project && (
                  <Link
                    to={`/project/${m.project.id}`}
                    className={`block rounded-xl p-2.5 mb-1.5 border ${
                      mine ? 'bg-white/10 border-white/25 hover:bg-white/20' : 'bg-soil-50 border-soil-200 hover:bg-soil-100'
                    }`}
                  >
                    <span className={`flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider ${mine ? 'text-sky-100' : 'text-sky-700'}`}>
                      <Lightbulb className="w-3 h-3" />
                      Innovation · {m.project.category}
                    </span>
                    <span className="block text-sm font-bold leading-snug mt-0.5">{m.project.title}</span>
                    <span className={`block text-xs mt-0.5 line-clamp-2 ${mine ? 'text-sky-50/90' : 'text-soil-600'}`}>
                      {m.project.shortDescription}
                    </span>
                  </Link>
                )}
                {!m.project && !m.body && <p className="text-sm italic opacity-80">Sent an innovation that was removed</p>}
                {m.body && <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">{m.body}</p>}
                <p className={`text-[10px] mt-0.5 text-right ${mine ? 'text-sky-100' : 'text-soil-400'}`}>{timeOf(m.createdAt)}</p>
              </div>
            </div>
            {onDelete && picked === m.id && (
              <div className="flex justify-end gap-1.5 mt-1">
                <button
                  type="button"
                  onClick={() => setPicked(null)}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-soil-600 bg-white border border-soil-200 hover:bg-soil-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPicked(null);
                    onDelete(m);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-white bg-red-600 hover:bg-red-700"
                >
                  <Trash2 className="w-3 h-3" />
                  Delete for everyone
                </button>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
};

/** Keeps a scroll box at the bottom when new messages arrive, unless the reader scrolled up */
function useStickToBottom(dep: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const onScroll = () => {
    const el = ref.current;
    if (el) atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && atBottom.current) el.scrollTop = el.scrollHeight;
  }, [dep]);
  const toBottom = () => {
    atBottom.current = true;
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  };
  return { ref, onScroll, toBottom };
}

export const ChatPage: React.FC = () => {
  const { userId } = useParams<{ userId?: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated, isStudent } = useAuth();
  const { pulse, refresh, goFast } = useLive();

  const [conversations, setConversations] = useState<ChatConversation[] | null>(null);
  const [thread, setThread] = useState<ChatThread | null>(null);
  const [threadError, setThreadError] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [confirmChat, setConfirmChat] = useState(false);
  const [deletingChat, setDeletingChat] = useState(false);
  const threadUser = useRef<string | undefined>(undefined);
  const threadRef = useRef<ChatThread | null>(null);
  threadRef.current = thread;
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scroll = useStickToBottom(thread?.messages.length);

  // Check for new messages every 2 seconds while this page is open
  useEffect(() => (isStudent ? goFast() : undefined), [isStudent, goFast]);

  const loadConversations = useCallback(() => {
    api.messages.conversations().then(setConversations).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (isStudent) loadConversations();
  }, [isStudent, loadConversations]);

  // Open a conversation
  useEffect(() => {
    threadUser.current = userId;
    setThread(null);
    setThreadError('');
    setDraft('');
    setSendError('');
    if (!userId || !isStudent) return;
    api.messages
      .thread(userId)
      .then((t) => {
        if (threadUser.current !== userId) return;
        setThread(t);
        scroll.toBottom();
        loadConversations(); // its unread count is now 0
        refresh();
      })
      .catch((err) => threadUser.current === userId && setThreadError(err instanceof Error ? err.message : 'Could not open this chat.'));
  }, [userId, isStudent]); // eslint-disable-line react-hooks/exhaustive-deps

  // A new message somewhere: fetch only what's new in the open chat, and update the list
  const fetchNew = useCallback(() => {
    loadConversations();
    const id = threadUser.current;
    const t = threadRef.current;
    if (!id || !t || t.user.id !== id) return;
    const after = t.messages.length ? t.messages[t.messages.length - 1].seq : 0;
    api.messages
      .thread(id, after)
      .then((n) => {
        if (threadUser.current !== id) return;
        setThread((cur) =>
          cur && cur.user.id === id ? { ...cur, connected: n.connected, messages: mergeMessages(cur.messages, n.messages) } : cur,
        );
        if (n.messages.some((m) => m.recipientId === user?.id)) refresh(); // they're read now
      })
      .catch(() => undefined);
  }, [loadConversations, refresh, user?.id]);
  useOnChange(pulse?.messages?.lastSeq, fetchNew);
  // Messages were deleted (by me elsewhere, or by them): reload the open chat in full
  const reloadThread = useCallback(() => {
    loadConversations();
    const id = threadUser.current;
    if (!id) return;
    api.messages
      .thread(id)
      .then((t) => threadUser.current === id && setThread(t))
      .catch(() => undefined);
  }, [loadConversations]);
  useOnChange(pulse?.messages?.version, reloadThread);

  const deleteMessage = async (m: ChatMessage) => {
    const id = threadUser.current;
    if (!id) return;
    // Gone at once; put back if the server says no
    setThread((cur) => (cur ? { ...cur, messages: cur.messages.filter((x) => x.id !== m.id) } : cur));
    setSendError('');
    try {
      await api.messages.remove(id, m.id);
      loadConversations();
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Could not delete the message.');
      reloadThread();
    }
  };

  const deleteChat = async () => {
    if (!userId) return;
    setDeletingChat(true);
    try {
      await api.messages.removeChat(userId);
      setConfirmChat(false);
      setThread((cur) => (cur ? { ...cur, messages: [] } : cur));
      loadConversations();
      navigate('/chat');
    } catch (err) {
      setConfirmChat(false);
      setSendError(err instanceof Error ? err.message : 'Could not delete the chat.');
    } finally {
      setDeletingChat(false);
    }
  };
  // Connected or disconnected meanwhile: refresh who can be messaged
  useOnChange(pulse?.connections?.sig, fetchNew);

  const send = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = draft.trim();
    if (!text || !thread || sending) return;
    // Clear the box at once and keep the cursor in it, so the keyboard stays open for the next message
    setDraft('');
    setSending(true);
    setSendError('');
    try {
      const m = await api.messages.send(thread.user.id, text);
      setThread((cur) => (cur && cur.user.id === m.recipientId ? { ...cur, messages: mergeMessages(cur.messages, [m]) } : cur));
      scroll.toBottom();
      loadConversations();
    } catch (err) {
      setDraft((cur) => cur || text); // give the text back so it can be sent again
      setSendError(err instanceof Error ? err.message : 'Message not sent. Please try again.');
    } finally {
      setSending(false);
    }
  };

  if (!isAuthenticated || !isStudent) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <LegoEmptyState
          type="empty-notifications"
          title={isAuthenticated ? 'Chat is for innovators' : 'Sign in to chat'}
          description="Innovators chat with the people in their circle here."
          actionLabel={isAuthenticated ? 'Go home' : 'Sign in'}
          actionLink={isAuthenticated ? '/' : '/login?redirect=/chat'}
        />
      </div>
    );
  }

  const active = conversations?.find((c) => c.user.id === userId);
  const header = thread?.user ?? active?.user;

  return (
    <CircleShell active="chats" hideMenuOnPhone={!!userId}>
      <div className="h-[calc(100dvh-8rem)] md:h-[calc(100dvh-7.5rem)] bg-white md:border md:border-soil-200 md:rounded-2xl md:shadow-subtle overflow-hidden flex">
        {/* Conversation list (on phones: only when no chat is open) */}
        <aside className={`${userId ? 'hidden md:flex' : 'flex'} w-full md:w-80 md:border-r border-soil-200 flex-col min-h-0`}>
          <div className="px-4 py-3 border-b border-soil-200 flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-sky-600" />
            <h1 className="text-lg font-extrabold text-soil-950 font-display">Chats</h1>
          </div>
          <div className="flex-1 overflow-y-auto">
            {conversations === null && <p className="p-4 text-sm text-soil-500">Loading…</p>}
            {conversations?.length === 0 && (
              <div className="p-6 text-center">
                <p className="text-sm text-soil-600 mb-3">Connect with innovators to start chatting.</p>
                <Link
                  to="/circle?tab=suggestions"
                  className="inline-flex px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
                >
                  Find innovators
                </Link>
              </div>
            )}
            <ul>
              {conversations?.map((c) => (
                <li key={c.user.id}>
                  <Link
                    to={`/chat/${c.user.id}`}
                    className={`flex items-center gap-3 px-4 py-3 border-b border-soil-100 hover:bg-soil-50 ${
                      c.user.id === userId ? 'bg-sky-50 hover:bg-sky-50' : ''
                    }`}
                  >
                    <img src={c.user.avatarUrl || '/avatars/innovators/01.svg'} alt="" className="w-11 h-11 rounded-full border border-soil-200 bg-soil-100 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <span className={`text-sm truncate ${c.unread ? 'font-bold text-soil-950' : 'font-semibold text-soil-900'}`}>
                          {c.user.name}
                        </span>
                        {c.lastMessage && <span className="ml-auto text-[10px] text-soil-400 shrink-0">{shortTime(c.lastMessage.createdAt)}</span>}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs truncate ${c.unread ? 'text-soil-800 font-medium' : 'text-soil-500'}`}>
                          {c.lastMessage
                            ? `${c.lastMessage.fromMe ? 'You: ' : ''}${c.lastMessage.body || (c.lastMessage.projectTitle ? `💡 ${c.lastMessage.projectTitle}` : 'Sent an innovation')}`
                            : c.connected
                              ? 'Say hello 👋'
                              : ''}
                        </span>
                        {c.unread > 0 && (
                          <span className="ml-auto min-w-[1.25rem] h-5 px-1 rounded-full bg-sky-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                            {c.unread > 99 ? '99+' : c.unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        {/* The open chat */}
        <section className={`${userId ? 'flex' : 'hidden md:flex'} flex-1 flex-col min-w-0 min-h-0 bg-[#F7F7F5]`}>
          {!userId ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-soil-500">
              <MessageCircle className="w-10 h-10 text-soil-300 mb-2" />
              <p className="text-sm">Choose a conversation to start chatting.</p>
            </div>
          ) : (
            <>
              <div className="px-3 sm:px-4 py-2.5 bg-white border-b border-soil-200 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/chat')}
                  className="md:hidden p-1.5 -ml-1 rounded-lg text-soil-600 hover:bg-soil-100"
                  aria-label="Back to messages"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                {header && (
                  <Link to={`/profile/${header.id}`} className="flex items-center gap-3 min-w-0 group">
                    <img src={header.avatarUrl || '/avatars/innovators/01.svg'} alt="" className="w-9 h-9 rounded-full border border-soil-200 bg-soil-100" />
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-soil-950 truncate group-hover:text-sky-700">{header.name}</span>
                      <span className="block text-[11px] text-soil-500 truncate">
                        {[header.college, header.department].filter(Boolean).join(' · ')}
                      </span>
                    </span>
                  </Link>
                )}
                {thread && thread.messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setConfirmChat(true)}
                    className="ml-auto p-2 rounded-lg text-soil-500 hover:text-red-600 hover:bg-red-50"
                    aria-label="Delete chat"
                    title="Delete chat"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <p className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-[11px] text-amber-900 bg-amber-50 border-b border-amber-100 text-center">
                <Eye className="w-3.5 h-3.5 shrink-0" />
                Chats can be read by your college, your department and the ProjectX admin.
              </p>

              <div ref={scroll.ref} onScroll={scroll.onScroll} className="flex-1 overflow-y-auto px-3 sm:px-5 py-4">
                {threadError && <p className="text-sm text-red-600 text-center">{threadError}</p>}
                {!thread && !threadError && <p className="text-sm text-soil-500 text-center">Loading…</p>}
                {thread && thread.messages.length === 0 && (
                  <p className="text-sm text-soil-500 text-center mt-8">No messages yet. Say hello to {thread.user.name.split(' ')[0]}!</p>
                )}
                {thread && thread.messages.length > 0 && (
                  <p className="text-[11px] text-soil-400 text-center mb-2">Tap your message to delete it.</p>
                )}
                {thread && user && <MessageList messages={thread.messages} rightId={user.id} onDelete={deleteMessage} />}
              </div>

              {thread && (thread.connected ? (
                <form onSubmit={send} className="p-2.5 sm:p-3 bg-white border-t border-soil-200">
                  {sendError && <p className="text-xs text-red-600 mb-1.5 px-1">{sendError}</p>}
                  <div className="flex items-end gap-2">
                    <label htmlFor="chat-input" className="sr-only">Message</label>
                    <textarea
                      id="chat-input"
                      ref={inputRef}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value.slice(0, MAX))}
                      onKeyDown={(e) => {
                        // Enter sends; Shift+Enter adds a line
                        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                          e.preventDefault();
                          send();
                        }
                      }}
                      rows={1}
                      placeholder="Write a message…"
                      className="flex-1 max-h-32 min-h-[2.5rem] resize-none rounded-2xl border border-soil-200 bg-[#FAFAFA] px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500"
                      style={{ height: `${Math.min(8, Math.max(1, draft.split('\n').length)) * 1.4 + 1.1}rem` }}
                    />
                    <button
                      type="submit"
                      // Pressing Send must not take focus from the text box, or phones close the keyboard
                      onMouseDown={(e) => e.preventDefault()}
                      onTouchEnd={(e) => {
                        e.preventDefault();
                        send();
                      }}
                      disabled={!draft.trim()}
                      className="w-10 h-10 rounded-full bg-sky-600 text-white flex items-center justify-center hover:bg-sky-700 disabled:opacity-40 shrink-0"
                      aria-label="Send"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              ) : (
                <p className="p-3 text-xs text-center text-soil-500 bg-white border-t border-soil-200">
                  You are no longer connected with {thread.user.name}. Connect again to send messages.
                </p>
              ))}
            </>
          )}
        </section>
      </div>
      <ConfirmDialog
        open={confirmChat}
        title="Delete this chat?"
        message={`All messages between you and ${header?.name ?? 'this innovator'} will be deleted for both of you. This cannot be undone.`}
        confirmLabel="Delete chat"
        danger
        busy={deletingChat}
        onConfirm={deleteChat}
        onCancel={() => setConfirmChat(false)}
      />
    </CircleShell>
  );
};
