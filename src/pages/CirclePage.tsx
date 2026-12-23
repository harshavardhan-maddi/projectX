import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Users, Rss, UserPlus, Inbox, Search, MessageCircle } from 'lucide-react';
import { useLive, useOnChange } from '../context/LiveContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { ProjectCard } from '../components/project/ProjectCard';
import { LegoEmptyState } from '../components/lego/LegoEmptyState';
import { ConnectButton } from '../components/social/ConnectButton';
import type { ConnectionStatus, ConnectionsOverview, Project, UserSummary } from '../types';

type Tab = 'feed' | 'connections' | 'requests' | 'suggestions';
const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'feed', label: 'Feed', icon: Rss },
  { id: 'connections', label: 'Connections', icon: Users },
  { id: 'requests', label: 'Requests', icon: Inbox },
  { id: 'suggestions', label: 'Find innovators', icon: UserPlus },
];

const PersonRow: React.FC<{
  person: UserSummary;
  note?: string;
  status: ConnectionStatus;
  onChange: (status: ConnectionStatus) => void;
}> = ({ person, note, status, onChange }) => (
  <li className="flex items-center gap-3 p-3 bg-white border border-soil-200 rounded-xl">
    <img
      src={person.avatarUrl || '/avatars/innovators/01.svg'}
      alt=""
      className="w-11 h-11 rounded-full border border-soil-200 bg-soil-100 object-cover shrink-0"
    />
    <div className="min-w-0 flex-1">
      <Link to={`/profile/${person.id}`} className="text-sm font-semibold text-soil-900 hover:text-sky-700 block truncate">
        {person.name}
      </Link>
      <p className="text-xs text-soil-500 truncate">
        {[person.college, person.department].filter(Boolean).join(' · ')}
      </p>
      {note && <p className="text-[11px] text-soil-400">{note}</p>}
    </div>
    <div className="shrink-0 flex items-center gap-2">
      {status === 'connected' && (
        <Link
          to={`/chat/${person.id}`}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-soil-900 text-white hover:bg-soil-800"
          title={`Message ${person.name}`}
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Message</span>
        </Link>
      )}
      <ConnectButton userId={person.id} userName={person.name} status={status} onChange={onChange} size="sm" />
    </div>
  </li>
);

const since = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export const CirclePage: React.FC = () => {
  const { isAuthenticated, isStudent } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = (TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'feed') as Tab;

  const [overview, setOverview] = useState<ConnectionsOverview | null>(null);
  const [feed, setFeed] = useState<Project[] | null>(null);
  const [suggestions, setSuggestions] = useState<UserSummary[] | null>(null);
  // Status changes made on this page, so buttons update without reloading everything
  const [changed, setChanged] = useState<Record<string, ConnectionStatus>>({});
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('');

  const load = useCallback(() => {
    setError('');
    Promise.all([api.connections.overview(), api.connections.feed(), api.connections.suggestions()])
      .then(([o, f, s]) => {
        setOverview(o);
        setFeed(f);
        setSuggestions(s);
        setChanged({});
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load your circle.'));
  }, []);

  useEffect(() => {
    if (isStudent) load();
  }, [isStudent, load]);

  // Requests and acceptances by others appear without a refresh
  const { pulse } = useLive();
  useOnChange(pulse?.connections?.sig, load);

  if (!isAuthenticated || !isStudent) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <LegoEmptyState
          type="empty-dashboard"
          title={isAuthenticated ? 'Circles are for innovators' : 'Sign in to see your circle'}
          description="Innovators connect with each other and follow each other's innovations here."
          actionLabel={isAuthenticated ? 'Explore innovations' : 'Sign in'}
          actionLink={isAuthenticated ? '/' : '/login?redirect=/circle'}
        />
      </div>
    );
  }

  const statusOf = (id: string, base: ConnectionStatus) => changed[id] ?? base;
  const onChange = (id: string) => (s: ConnectionStatus) => {
    setChanged((c) => ({ ...c, [id]: s }));
    // A new connection brings their innovations into the feed
    if (s === 'connected' || base(id) === 'connected') api.connections.feed().then(setFeed).catch(() => undefined);
  };
  const base = (id: string): ConnectionStatus =>
    overview?.connections.some((c) => c.id === id)
      ? 'connected'
      : overview?.incoming.some((c) => c.id === id)
        ? 'pending_received'
        : overview?.outgoing.some((c) => c.id === id)
          ? 'pending_sent'
          : 'none';

  const pendingIncoming = overview?.incoming.filter((p) => statusOf(p.id, 'pending_received') === 'pending_received').length ?? 0;
  const q = filter.trim().toLowerCase();
  const matches = (p: UserSummary) => !q || `${p.name} ${p.college} ${p.department}`.toLowerCase().includes(q);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <div className="mb-6 pb-4 border-b border-soil-200">
        <h1 className="text-2xl md:text-3xl font-extrabold text-soil-950 font-display flex items-center gap-2">
          <Users className="w-7 h-7 text-sky-600" />
          My Circle
          <Link
            to="/chat"
            className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
          >
            <MessageCircle className="w-4 h-4" />
            Messages
            {!!pulse?.messages?.unread && (
              <span className="min-w-[1.25rem] h-5 px-1 rounded-full bg-white text-sky-700 text-[11px] flex items-center justify-center">
                {pulse.messages.unread > 99 ? '99+' : pulse.messages.unread}
              </span>
            )}
          </Link>
        </h1>
        <p className="text-xs text-soil-500 mt-1">
          {overview
            ? `${overview.connections.length} ${overview.connections.length === 1 ? 'connection' : 'connections'}`
            : 'Innovators you are connected with, and what they publish.'}
        </p>
      </div>

      <div role="tablist" className="flex gap-1 overflow-x-auto mb-6 -mx-1 px-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setParams(t.id === 'feed' ? {} : { tab: t.id }, { replace: true })}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
              tab === t.id ? 'bg-soil-900 text-white' : 'text-soil-600 hover:bg-soil-100'
            }`}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
            {t.id === 'requests' && pendingIncoming > 0 && (
              <span className="ml-0.5 min-w-[1.25rem] h-5 px-1 rounded-full bg-sky-600 text-white text-[11px] flex items-center justify-center">
                {pendingIncoming}
              </span>
            )}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-red-200 bg-red-50 text-sm text-red-700 mb-6 flex items-center gap-3">
          {error}
          <button onClick={load} className="ml-auto font-semibold underline">
            Try again
          </button>
        </div>
      )}

      {!overview && !error && (
        <div className="py-16 flex justify-center" aria-busy="true">
          <div className="w-8 h-8 rounded-full border-2 border-soil-200 border-t-sky-600 animate-spin" />
        </div>
      )}

      {overview && tab === 'feed' && (
        feed && feed.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {feed.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        ) : (
          <div className="bg-white border border-soil-200 rounded-2xl p-10">
            <LegoEmptyState
              type="no-projects"
              title={overview.connections.length ? 'Nothing new in your circle' : 'Your circle is empty'}
              description={
                overview.connections.length
                  ? 'Innovations published by your connections will appear here.'
                  : 'Connect with innovators to see their innovations here.'
              }
            />
            {!overview.connections.length && (
              <div className="text-center mt-4">
                <button
                  onClick={() => setParams({ tab: 'suggestions' }, { replace: true })}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
                >
                  <UserPlus className="w-4 h-4" />
                  Find innovators
                </button>
              </div>
            )}
          </div>
        )
      )}

      {overview && tab === 'connections' && (
        <>
          {overview.connections.length > 5 && (
            <div className="relative mb-4 max-w-sm">
              <Search className="w-4 h-4 text-soil-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Search connections"
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-soil-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              />
            </div>
          )}
          {overview.connections.length === 0 ? (
            <p className="text-sm text-soil-500">You have no connections yet.</p>
          ) : (
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {overview.connections.filter(matches).map((p) => (
                <PersonRow
                  key={p.id}
                  person={p}
                  note={`Connected since ${since(p.since)}`}
                  status={statusOf(p.id, 'connected')}
                  onChange={onChange(p.id)}
                />
              ))}
            </ul>
          )}
        </>
      )}

      {overview && tab === 'requests' && (
        <div className="space-y-8">
          <section>
            <h2 className="text-sm font-bold uppercase tracking-wider text-soil-700 mb-3">Received</h2>
            {overview.incoming.length === 0 ? (
              <p className="text-sm text-soil-500">No pending requests.</p>
            ) : (
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {overview.incoming.map((p) => (
                  <PersonRow
                    key={p.id}
                    person={p}
                    note={`Requested ${since(p.requestedAt)}`}
                    status={statusOf(p.id, 'pending_received')}
                    onChange={onChange(p.id)}
                  />
                ))}
              </ul>
            )}
          </section>
          <section>
            <h2 className="text-sm font-bold uppercase tracking-wider text-soil-700 mb-3">Sent</h2>
            {overview.outgoing.length === 0 ? (
              <p className="text-sm text-soil-500">You have no requests waiting.</p>
            ) : (
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {overview.outgoing.map((p) => (
                  <PersonRow
                    key={p.id}
                    person={p}
                    note={`Sent ${since(p.requestedAt)}`}
                    status={statusOf(p.id, 'pending_sent')}
                    onChange={onChange(p.id)}
                  />
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {overview && tab === 'suggestions' && (
        suggestions && suggestions.length > 0 ? (
          <>
            <p className="text-xs text-soil-500 mb-3">Innovators from your college are shown first.</p>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {suggestions.map((p) => (
                <PersonRow key={p.id} person={p} status={statusOf(p.id, 'none')} onChange={onChange(p.id)} />
              ))}
            </ul>
          </>
        ) : (
          <p className="text-sm text-soil-500">No new innovators to suggest right now. Check back later.</p>
        )
      )}
    </div>
  );
};
