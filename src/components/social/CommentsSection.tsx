import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Trash2, Send } from 'lucide-react';
import { api } from '../../services/api';
import { ConfirmDialog } from '../common/ConfirmDialog';
import type { ProjectComment } from '../../types';

const MAX = 2000;

function timeAgo(iso: string): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

interface CommentsSectionProps {
  projectId: string;
  publisherId: string;
  /** Comments open only on published innovations */
  open: boolean;
}

export const CommentsSection: React.FC<CommentsSectionProps> = ({ projectId, publisherId, open }) => {
  const [comments, setComments] = useState<ProjectComment[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [body, setBody] = useState('');
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState('');
  const [toDelete, setToDelete] = useState<ProjectComment | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api.projects
      .comments(projectId)
      .then((c) => !cancelled && setComments(c))
      .catch((err) => !cancelled && setLoadError(err instanceof Error ? err.message : 'Could not load comments.'));
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  // Jump to the comments when arriving from a notification link (#comments)
  useEffect(() => {
    if (comments && window.location.hash === '#comments') {
      document.getElementById('comments')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [comments]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = body.trim();
    if (!text) return;
    setPosting(true);
    setPostError('');
    try {
      const c = await api.projects.addComment(projectId, text);
      setComments((prev) => [...(prev ?? []), c]);
      setBody('');
    } catch (err) {
      setPostError(err instanceof Error ? err.message : 'Could not post your comment.');
    } finally {
      setPosting(false);
    }
  };

  const remove = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api.projects.removeComment(projectId, toDelete.id);
      setComments((prev) => (prev ?? []).filter((c) => c.id !== toDelete.id));
      setToDelete(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not delete the comment.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section id="comments" className="bg-white border border-soil-200 rounded-2xl p-6 md:p-8 shadow-subtle scroll-mt-24">
      <h2 className="text-xl font-bold text-soil-950 font-display tracking-tight border-b border-soil-100 pb-3 mb-5 flex items-center gap-2">
        <MessageSquare className="w-5 h-5 text-soil-600" />
        Comments {comments && comments.length > 0 && <span className="text-soil-400 font-semibold">({comments.length})</span>}
      </h2>

      {comments === null && !loadError && <p className="text-sm text-soil-500">Loading comments…</p>}
      {loadError && <p className="text-sm text-red-600">{loadError}</p>}

      {comments && comments.length === 0 && (
        <p className="text-sm text-soil-500 mb-5">No comments yet. {open && 'Be the first to share your thoughts.'}</p>
      )}

      {comments && comments.length > 0 && (
        <ul className="space-y-4 mb-6">
          {comments.map((c) => (
            <li key={c.id} className="flex gap-3">
              <img
                src={c.author.avatarUrl || '/avatars/innovators/01.svg'}
                alt=""
                className="w-9 h-9 rounded-full border border-soil-200 bg-soil-100 object-cover shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  {c.author.role === 'student' ? (
                    <Link to={`/profile/${c.author.id}`} className="text-sm font-semibold text-soil-900 hover:text-sky-700">
                      {c.author.name}
                    </Link>
                  ) : (
                    <span className="text-sm font-semibold text-soil-900">{c.author.name}</span>
                  )}
                  {c.author.id === publisherId && (
                    <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-sky-100 text-sky-800">Creator</span>
                  )}
                  {c.author.role !== 'student' && (
                    <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-soil-100 text-soil-700">
                      {c.author.role === 'admin' ? 'Admin' : c.author.role === 'college' ? 'College' : 'Department'}
                    </span>
                  )}
                  <span className="text-[11px] text-soil-400">{timeAgo(c.createdAt)}</span>
                  {c.canDelete && (
                    <button
                      type="button"
                      onClick={() => setToDelete(c)}
                      className="ml-auto p-1 rounded text-soil-400 hover:text-red-600 hover:bg-red-50"
                      aria-label="Delete comment"
                      title="Delete comment"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <p className="text-sm text-soil-800 whitespace-pre-line break-words leading-relaxed">{c.body}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {open ? (
        <form onSubmit={submit} className="space-y-2">
          <label htmlFor="new-comment" className="sr-only">
            Write a comment
          </label>
          <textarea
            id="new-comment"
            value={body}
            onChange={(e) => setBody(e.target.value.slice(0, MAX))}
            rows={3}
            placeholder="Write a comment…"
            className="w-full rounded-xl border border-soil-200 bg-[#FAFAFA] px-3 py-2 text-sm text-soil-900 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500 resize-y"
          />
          <div className="flex items-center gap-3">
            {postError ? (
              <p className="text-xs text-red-600">{postError}</p>
            ) : (
              <span className="text-[11px] text-soil-400">
                {body.length}/{MAX}
              </span>
            )}
            <button
              type="submit"
              disabled={posting || !body.trim()}
              className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {posting ? 'Posting…' : 'Comment'}
            </button>
          </div>
        </form>
      ) : (
        <p className="text-xs text-soil-500">Comments open once this innovation is published.</p>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete this comment?"
        message="It will be removed for everyone. This cannot be undone."
        confirmLabel="Delete"
        danger
        busy={deleting}
        onConfirm={remove}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
};
