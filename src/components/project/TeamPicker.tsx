import React, { useEffect, useRef, useState } from 'react';
import { User, Users, Search, X, Loader2, Crown } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import type { UserSummary } from '../../types';

export const MAX_TEAMMATES = 5;

const Avatar: React.FC<{ person: { name: string; avatarUrl?: string }; size?: string }> = ({ person, size = 'w-9 h-9' }) => (
  <div className={`${size} rounded-full bg-soil-200 overflow-hidden border border-soil-200 shrink-0 flex items-center justify-center text-xs font-bold text-soil-700`}>
    {person.avatarUrl ? <img src={person.avatarUrl} alt="" className="w-full h-full object-cover" /> : person.name[0]}
  </div>
);

/** One team-mate slot: empty shows a search box, filled shows the innovator. */
const MemberSlot: React.FC<{
  index: number;
  member: UserSummary | null;
  taken: string[];
  onPick: (m: UserSummary | null) => void;
}> = ({ index, member, taken, onPick }) => {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<UserSummary[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setResults(null);
      return;
    }
    setLoading(true);
    let live = true;
    const t = setTimeout(() => {
      api.connections
        .search(term)
        .then((r) => live && setResults(r))
        .catch(() => live && setResults([]))
        .finally(() => live && setLoading(false));
    }, 300);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  if (member) {
    return (
      <div className="flex items-center gap-3 p-2.5 rounded-xl border border-sky-200 bg-sky-50/40">
        <span className="text-[11px] font-bold text-soil-400 w-4 text-center">{index + 1}</span>
        <Avatar person={member} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-soil-900 truncate">{member.name}</p>
          <p className="text-[11px] text-soil-500 truncate">
            {[member.department, member.college].filter(Boolean).join(' · ')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onPick(null)}
          className="p-1.5 rounded-lg text-soil-400 hover:text-red-600 hover:bg-white"
          aria-label={`Remove ${member.name}`}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(q.trim());
  const shown = results?.filter((r) => !taken.includes(r.id)) ?? null;

  return (
    <div ref={boxRef} className="relative flex items-center gap-3">
      <span className="text-[11px] font-bold text-soil-400 w-4 text-center">{index + 1}</span>
      <div className="relative flex-1">
        <Search className="w-4 h-4 text-soil-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={`Team mate ${index + 1}: email ID or name`}
          aria-label={`Team mate ${index + 1}`}
          className="w-full text-sm bg-[#FAFAFA] border border-dashed border-soil-300 rounded-xl py-2.5 pl-9 pr-9 text-soil-900 placeholder-soil-400 focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-400 focus:border-solid"
        />
        {loading && <Loader2 className="w-4 h-4 text-soil-400 absolute right-3 top-1/2 -translate-y-1/2 animate-spin" />}

        {open && q.trim().length >= 2 && !loading && shown && (
          <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-soil-200 rounded-xl shadow-lg overflow-hidden max-h-64 overflow-y-auto">
            {shown.length === 0 ? (
              <p className="p-3 text-xs text-soil-500">
                {isEmail
                  ? 'No innovator on ProjectX uses this email ID. Ask them to sign up first.'
                  : 'No innovator found. Try their full email ID.'}
              </p>
            ) : (
              shown.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onPick(r);
                    setQ('');
                    setOpen(false);
                  }}
                  className="w-full flex items-center gap-3 p-2.5 text-left hover:bg-soil-50"
                >
                  <Avatar person={r} size="w-8 h-8" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-soil-900 truncate">{r.name}</p>
                    <p className="text-[11px] text-soil-500 truncate">{[r.department, r.college].filter(Boolean).join(' · ')}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Step 1 of publishing: Individual or Team. For a team, choose how many team mates,
 * then pick each one (by email ID or by searching names). The publisher leads the team.
 */
export const TeamPicker: React.FC<{
  isTeam: boolean;
  members: (UserSummary | null)[];
  onChange: (isTeam: boolean, members: (UserSummary | null)[]) => void;
}> = ({ isTeam, members, onChange }) => {
  const { user } = useAuth();
  const count = members.length;

  const setCount = (n: number) => {
    const next = members.slice(0, n);
    while (next.length < n) next.push(null);
    onChange(true, next);
  };

  const choice = (team: boolean, Icon: typeof User, title: string, hint: string) => (
    <button
      type="button"
      onClick={() => (team ? onChange(true, count ? members : [null]) : onChange(false, members))}
      aria-pressed={isTeam === team}
      className={`flex-1 flex items-center gap-3 p-3.5 rounded-xl border-2 text-left transition-colors ${
        isTeam === team ? 'border-sky-500 bg-sky-50/60' : 'border-soil-200 hover:border-soil-300 bg-white'
      }`}
    >
      <span className={`w-10 h-10 rounded-full flex items-center justify-center ${isTeam === team ? 'bg-sky-600 text-white' : 'bg-soil-100 text-soil-600'}`}>
        <Icon className="w-5 h-5" />
      </span>
      <span>
        <span className="block text-sm font-bold text-soil-900">{title}</span>
        <span className="block text-[11px] text-soil-500">{hint}</span>
      </span>
    </button>
  );

  return (
    <div className="space-y-4">
      <div>
        <p className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1.5">
          Publish as <span className="text-red-500">*</span>
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          {choice(false, User, 'Individual', 'Only you built it')}
          {choice(true, Users, 'Team', 'You and your team mates')}
        </div>
      </div>

      {isTeam && (
        <div className="p-4 rounded-xl border border-soil-200 bg-[#FAFAFA] space-y-4">
          <div>
            <p className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1.5">
              How many team mates? <span className="text-red-500">*</span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {Array.from({ length: MAX_TEAMMATES }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setCount(n)}
                  aria-pressed={count === n}
                  className={`w-10 h-10 rounded-lg text-sm font-bold border ${
                    count === n ? 'bg-sky-600 border-sky-600 text-white' : 'bg-white border-soil-200 text-soil-700 hover:border-soil-400'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-soil-500 mt-1.5">
              Not counting you. Team size: {count + 1}.
            </p>
          </div>

          <div className="space-y-2">
            <p className="block text-xs font-bold uppercase tracking-wider text-soil-700">Team members</p>
            {user && (
              <div className="flex items-center gap-3 p-2.5 rounded-xl border border-soil-200 bg-white">
                <span className="w-4" />
                <Avatar person={user} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-soil-900 truncate">{user.name} (you)</p>
                  <p className="text-[11px] text-soil-500 truncate">{[user.department, user.college].filter(Boolean).join(' · ')}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">
                  <Crown className="w-3 h-3" /> Leader
                </span>
              </div>
            )}
            {members.map((m, i) => (
              <MemberSlot
                key={i}
                index={i}
                member={m}
                taken={members.filter((x): x is UserSummary => !!x).map((x) => x.id)}
                onPick={(picked) => onChange(true, members.map((x, j) => (j === i ? picked : x)))}
              />
            ))}
            <p className="text-[11px] text-soil-500">
              Type a team mate's email ID, or search their name, and pick them. They must have a ProjectX innovator account.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
