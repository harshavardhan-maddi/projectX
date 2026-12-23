import React from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, Rss, Users, Inbox, UserPlus } from 'lucide-react';
import { useLive } from '../../context/LiveContext';

export type CircleSection = 'chats' | 'feed' | 'connections' | 'requests' | 'suggestions';

/** The circle's sections, Chats first. `short` is the label in the narrow phone menu. */
const ITEMS: { id: CircleSection; label: string; short: string; icon: React.ElementType; to: string }[] = [
  { id: 'chats', label: 'Chats', short: 'Chats', icon: MessageCircle, to: '/chat' },
  { id: 'feed', label: 'Feed', short: 'Feed', icon: Rss, to: '/circle?tab=feed' },
  { id: 'connections', label: 'Connections', short: 'People', icon: Users, to: '/circle?tab=connections' },
  { id: 'requests', label: 'Requests', short: 'Requests', icon: Inbox, to: '/circle?tab=requests' },
  { id: 'suggestions', label: 'Find innovators', short: 'Find', icon: UserPlus, to: '/circle?tab=suggestions' },
];

export const circleSectionLabel = (id: CircleSection) => ITEMS.find((i) => i.id === id)!.label;

const Badge: React.FC<{ n: number; className?: string }> = ({ n, className = '' }) =>
  n > 0 ? (
    <span
      className={`min-w-[1.125rem] h-[1.125rem] px-1 rounded-full bg-sky-600 text-white text-[10px] font-bold flex items-center justify-center ${className}`}
    >
      {n > 99 ? '99+' : n}
    </span>
  ) : null;

/**
 * My Circle: a menu on the left (a narrow icon rail on phones) and the section beside it.
 * On phones the rail is hidden while a chat is open, so the chat gets the full width.
 */
export const CircleShell: React.FC<{
  active: CircleSection;
  hideMenuOnPhone?: boolean;
  children: React.ReactNode;
}> = ({ active, hideMenuOnPhone = false, children }) => {
  const { pulse } = useLive();
  const badges: Partial<Record<CircleSection, number>> = {
    chats: pulse?.messages?.unread ?? 0,
    requests: pulse?.connections?.pendingIncoming ?? 0,
  };

  return (
    <div className="max-w-6xl mx-auto md:px-6 lg:px-8 md:py-6 flex items-start">
      <nav
        aria-label="My Circle"
        className={`${hideMenuOnPhone ? 'hidden md:block' : 'block'} shrink-0 sticky top-16 md:top-24 w-[4.5rem] md:w-52 md:mr-6 h-[calc(100dvh-8rem)] md:h-auto bg-white md:bg-transparent border-r md:border-0 border-soil-200`}
      >
        <p className="hidden md:flex items-center gap-2 px-3 mb-3 text-lg font-extrabold text-soil-950 font-display">
          <Users className="w-5 h-5 text-sky-600" />
          My Circle
        </p>
        <ul className="flex flex-col gap-1 p-1.5 md:p-0">
          {ITEMS.map((item) => {
            const on = item.id === active;
            const n = badges[item.id] ?? 0;
            return (
              <li key={item.id}>
                <Link
                  to={item.to}
                  aria-current={on ? 'page' : undefined}
                  className={`relative flex flex-col md:flex-row items-center gap-0.5 md:gap-3 px-1 md:px-3 py-2 md:py-2.5 rounded-xl font-semibold transition-colors ${
                    on ? 'bg-sky-50 text-sky-700 md:bg-soil-900 md:text-white' : 'text-soil-600 hover:bg-soil-100 hover:text-soil-900'
                  }`}
                >
                  <item.icon className="w-5 h-5 shrink-0" strokeWidth={on ? 2.4 : 1.9} />
                  <span className="md:hidden text-[10px] leading-tight">{item.short}</span>
                  <span className="hidden md:inline text-sm">{item.label}</span>
                  {/* On phones the count sits on the icon, on desktop at the end of the row */}
                  <Badge n={n} className="md:hidden absolute top-1 right-2" />
                  <Badge n={n} className="hidden md:flex ml-auto" />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
};
