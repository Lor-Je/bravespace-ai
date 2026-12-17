import React, { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../../api/client';
import { ConferenceNotification } from '../../types';
import {
  Bell,
  Calendar,
  Clock,
  MapPin,
  CheckCheck,
  CalendarX2,
  CalendarClock,
  Sparkles,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';

interface NotificationBellProps {
  activeView: string;
  onOpenBookings: () => void;
}

function getEventVisuals(eventType: string) {
  switch (eventType) {
    case 'REMINDER_HOURS':
      return {
        label: 'Hours Reminder',
        pillClass:
          'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/40',
        iconBg: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
        Icon: Clock,
      };
    case 'REMINDER_DAYS':
      return {
        label: 'Days Reminder',
        pillClass:
          'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/40',
        iconBg: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
        Icon: Bell,
      };
    case 'RESCHEDULED':
      return {
        label: 'Rescheduled',
        pillClass:
          'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-400/40',
        iconBg: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400',
        Icon: CalendarClock,
      };
    case 'CANCELLED':
      return {
        label: 'Cancelled',
        pillClass:
          'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/40',
        iconBg: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
        Icon: CalendarX2,
      };
    case 'SCHEDULED':
    default:
      return {
        label: 'Scheduled',
        pillClass:
          'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40',
        iconBg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
        Icon: Calendar,
      };
  }
}

function formatScheduleDate(iso?: string | null) {
  if (!iso) return null;
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatRelativeCreated(iso?: string) {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  const diffMin = Math.max(0, Math.round((Date.now() - dt.getTime()) / 60000));
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHrs = Math.round(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.round(diffHrs / 24);
  return `${diffDays}d ago`;
}

export const NotificationBell: React.FC<NotificationBellProps> = ({
  activeView,
  onOpenBookings,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<ConferenceNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const fetchNotifications = useCallback(async (silent = true) => {
    if (!silent) setLoading(true);
    try {
      const data = await api.getConferenceNotifications();
      const list = Array.isArray(data?.notifications) ? data.notifications : [];
      setNotifications(list);
      setUnreadCount(
        typeof data?.unread_count === 'number'
          ? data.unread_count
          : list.filter((n) => !n.is_read).length
      );
    } catch {
      // Silently ignore background poll failures so navbar never breaks
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications(true);
    const interval = window.setInterval(() => {
      fetchNotifications(true);
    }, 45000);

    const handleRefreshEvent = () => {
      fetchNotifications(true);
    };
    window.addEventListener('bravespace:notifications-refresh', handleRefreshEvent);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('bravespace:notifications-refresh', handleRefreshEvent);
    };
  }, [fetchNotifications, activeView]);

  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const handleToggle = () => {
    const next = !isOpen;
    setIsOpen(next);
    if (next) {
      fetchNotifications(false);
    }
  };

  const handleMarkRead = async (notif: ConferenceNotification) => {
    if (notif.is_read) return;
    setNotifications((prev) =>
      prev.map((n) =>
        n.notification_id === notif.notification_id ? { ...n, is_read: true } : n
      )
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    if (notif.notification_id > 0) {
      try {
        await api.markNotificationRead(notif.notification_id);
      } catch {
        // Non-blocking
      }
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || markingAll) return;
    setMarkingAll(true);
    try {
      await api.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch {
      // Non-blocking
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        className={`relative p-2 rounded-xl neu-pill transition-all btn-tactile flex items-center justify-center ${
          isOpen
            ? 'text-sky-600 dark:text-sky-400 border-sky-400/60'
            : 'text-slate-600 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-400'
        }`}
        title="Conference Notifications & Reminders"
        aria-label="Conference Notifications"
      >
        <Bell className={`w-4 h-4 ${unreadCount > 0 ? 'text-sky-600 dark:text-sky-400' : ''}`} />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-gradient-to-r from-rose-500 to-amber-500 text-white text-[10px] font-extrabold leading-none flex items-center justify-center shadow-md shadow-rose-500/35 ring-2 ring-white dark:ring-slate-900 animate-pulse">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed sm:absolute right-3 sm:right-0 top-[4.5rem] sm:top-auto sm:mt-2 w-[calc(100vw-1.5rem)] sm:w-[24rem] max-w-md rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border border-slate-200/80 dark:border-slate-700/75 shadow-[0_24px_60px_-12px_rgba(15,23,42,0.28)] dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.72)] z-50 overflow-hidden animate-modal-pop">
            {/* Popover Header */}
            <div className="px-4 py-3 border-b border-slate-200/80 dark:border-slate-700/70 flex items-center justify-between gap-2 bg-slate-50/95 dark:bg-slate-950/80">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Bell className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                    Conference Alerts
                  </h4>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    {unreadCount > 0
                      ? `${unreadCount} unread reminder${unreadCount === 1 ? '' : 's'}`
                      : 'All caught up'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => fetchNotifications(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/70 transition-colors"
                  title="Refresh notifications"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  disabled={unreadCount === 0 || markingAll}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold text-sky-700 dark:text-sky-300 bg-sky-500/10 hover:bg-sky-500/20 disabled:opacity-40 transition-colors"
                >
                  <CheckCheck className="w-3 h-3" />
                  Mark all read
                </button>
              </div>
            </div>

            {/* Notification Feed */}
            <div className="max-h-[60vh] sm:max-h-96 overflow-y-auto divide-y divide-slate-200/50 dark:divide-slate-700/40">
              {loading && notifications.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <RefreshCw className="w-5 h-5 text-sky-500 animate-spin mx-auto" />
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Loading conference alerts...
                  </p>
                </div>
              ) : notifications.length === 0 ? (
                <div className="py-10 px-6 text-center space-y-2">
                  <div className="w-10 h-10 rounded-2xl neu-inset flex items-center justify-center mx-auto text-slate-400">
                    <Sparkles className="w-5 h-5 text-sky-500" />
                  </div>
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    No conference alerts yet
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Booking confirmations, reschedules, and days/hours reminders will appear here.
                  </p>
                </div>
              ) : (
                notifications.map((notif) => {
                  const visual = getEventVisuals(notif.event_type);
                  const EventIcon = visual.Icon;
                  const schedLabel = formatScheduleDate(notif.conference_schedule);

                  return (
                    <button
                      key={`${notif.notification_id}-${notif.created_at}`}
                      type="button"
                      onClick={() => handleMarkRead(notif)}
                      className={`w-full text-left px-4 py-3 transition-colors flex items-start gap-3 ${
                        !notif.is_read
                          ? 'bg-sky-50/90 dark:bg-sky-950/45 hover:bg-sky-100/80 dark:hover:bg-sky-900/50'
                          : 'bg-white/70 dark:bg-slate-900/70 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${visual.iconBg}`}
                      >
                        <EventIcon className="w-4 h-4" />
                      </div>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                            {notif.title}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {!notif.is_read && (
                              <span className="w-2 h-2 rounded-full bg-sky-500 shrink-0" />
                            )}
                            <span className="text-[10px] font-mono text-slate-400">
                              {formatRelativeCreated(notif.created_at)}
                            </span>
                          </div>
                        </div>

                        <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                          {notif.message}
                        </p>

                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          <span
                            className={`inline-flex items-center px-1.5 py-0.5 rounded-md border text-[10px] font-bold ${visual.pillClass}`}
                          >
                            {notif.lead_time_label || visual.label}
                          </span>
                          {notif.anonymous_token && (
                            <span className="px-1.5 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono text-[10px] font-bold">
                              {notif.anonymous_token}
                            </span>
                          )}
                          {schedLabel && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                              <Clock className="w-2.5 h-2.5 text-sky-500" />
                              {schedLabel}
                            </span>
                          )}
                          {notif.venue && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[180px]">
                              <MapPin className="w-2.5 h-2.5 text-indigo-500 shrink-0" />
                              <span className="truncate">{notif.venue}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Popover Footer */}
            <div className="p-2.5 border-t border-slate-200/80 dark:border-slate-700/70 bg-slate-50/95 dark:bg-slate-950/80">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenBookings();
                }}
                className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-sky-500/20 btn-tactile"
              >
                <Calendar className="w-3.5 h-3.5" />
                Open Booking Calendar
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
      )}
    </div>
  );
};
