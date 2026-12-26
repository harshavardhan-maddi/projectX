import React from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Heart, MessageSquare, AlertCircle, Award, MessageCircle, UserPlus, Share2, Eye, LogIn } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import { useAuth } from '../context/AuthContext';
import { LegoEmptyState } from '../components/lego/LegoEmptyState';
import { DeviceNotifications } from '../components/notifications/DeviceNotifications';

export const NotificationsPage: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const { notifications, markAsRead, markAllAsRead } = useNotifications();

  if (!isAuthenticated || !user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <LegoEmptyState
          type="empty-notifications"
          title="Sign in to see notifications"
          description="You’ll see stars and feedback on your projects here."
          actionLabel="Sign in"
          actionLink="/login?redirect=/notifications"
        />
      </div>
    );
  }

  const getIcon = (type: string) => {
    switch (type) {
      case 'like':
        return <Heart className="w-4 h-4 text-red-500 fill-red-100" />;
      case 'recommendation':
        return <MessageSquare className="w-4 h-4 text-sky-600" />;
      case 'comment':
        return <MessageCircle className="w-4 h-4 text-emerald-600" />;
      case 'connection':
        return <UserPlus className="w-4 h-4 text-sky-600" />;
      case 'share':
        return <Share2 className="w-4 h-4 text-violet-600" />;
      case 'visit':
        return <Eye className="w-4 h-4 text-amber-600" />;
      case 'login':
        return <LogIn className="w-4 h-4 text-emerald-600" />;
      case 'moderation':
        return <Award className="w-4 h-4 text-soil-600" />;
      default:
        return <Bell className="w-4 h-4 text-soil-600" />;
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-soil-200">
        <div>
          <h1 className="text-2xl font-bold text-soil-950 font-display">
            Activity & Notifications
          </h1>
          <p className="text-xs text-soil-500 mt-0.5">
            Real-time updates regarding your published innovations and peer feedback.
          </p>
        </div>

        {notifications.length > 0 && (
          <button
            onClick={markAllAsRead}
            className="flex items-center gap-1.5 text-xs font-semibold text-soil-700 hover:text-soil-950 bg-white border border-soil-200 px-3 py-1.5 rounded-lg shadow-subtle hover:bg-soil-50"
          >
            <CheckCheck className="w-4 h-4 text-sky-600" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      <DeviceNotifications />

      {notifications.length === 0 ? (
        <div className="bg-white border border-soil-200 rounded-2xl p-8 shadow-subtle">
          <LegoEmptyState
            type="empty-notifications"
          />
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((notif) => (
            <div
              key={notif.id}
              onClick={() => markAsRead(notif.id)}
              className={`p-4 rounded-xl border transition-all cursor-pointer flex items-start gap-3.5 ${
                notif.read
                  ? 'bg-white border-soil-200/90 text-soil-700'
                  : 'bg-sky-50/40 border-sky-300 text-soil-900 shadow-subtle'
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-soil-100 flex items-center justify-center shrink-0 mt-0.5">
                {getIcon(notif.type)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <h4 className="font-bold text-xs sm:text-sm text-soil-950">{notif.title}</h4>
                  <span className="text-[10px] text-soil-400 font-mono">
                    {new Date(notif.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                  </span>
                </div>
                <p className="text-xs text-soil-600 leading-relaxed mb-2">{notif.message}</p>
                {notif.link && (
                  <Link
                    to={notif.link}
                    className="text-xs font-bold text-sky-700 hover:underline inline-flex items-center gap-1"
                  >
                    <span>View Details</span>
                    <span>→</span>
                  </Link>
                )}
              </div>

              {!notif.read && (
                <div className="w-2 h-2 rounded-full bg-sky-500 shrink-0 mt-2"></div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
