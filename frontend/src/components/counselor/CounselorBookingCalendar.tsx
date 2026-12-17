import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../../api/client';
import {
  User,
  BookingCalendarResponse,
  BookingItem,
  CalendarSlot,
} from '../../types';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Plus,
  Bell,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  CalendarClock,
  CalendarX2,
  X,
  Sparkles,
  ShieldCheck,
  Send,
} from 'lucide-react';

interface CounselorBookingCalendarProps {
  currentUser: User | null;
}

const DEFAULT_VENUES = [
  'UC Main Guidance Office - Room 204',
  'CPC Conference Room',
  'OSA Mediation Room',
];

const REMINDER_PRESETS = [
  { value: '24,2', label: '1 Day & 2 Hours Before' },
  { value: '48,24,2', label: '2 Days, 1 Day & 2 Hours Before' },
  { value: '24,6,1', label: '1 Day, 6 Hours & 1 Hour Before' },
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function toLocalDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function formatReadableDate(dateStr: string): string {
  const d = parseLocalDate(dateStr);
  return d.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatBookingDateTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatReminderLeadText(leadStr?: string): string {
  if (!leadStr) return '24h & 2h before';
  const parts = leadStr
    .split(',')
    .map((p) => parseInt(p.trim(), 10))
    .filter((n) => !Number.isNaN(n) && n > 0)
    .sort((a, b) => b - a);
  if (parts.length === 0) return '24h & 2h before';
  const labels = parts.map((h) => (h >= 24 && h % 24 === 0 ? `${h / 24}d` : `${h}h`));
  if (labels.length === 1) return `${labels[0]} before`;
  return `${labels.slice(0, -1).join(', ')} & ${labels[labels.length - 1]} before`;
}

function getUrgencyBadgeClass(urgency: string) {
  switch (urgency) {
    case 'HOURS':
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/50';
    case 'DAYS':
      return 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/50';
    case 'PAST':
      return 'bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-400/40';
    case 'UPCOMING':
    default:
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/45';
  }
}

function getDepartmentScopeLabel(user: User | null): string {
  if (!user || user.role === 'Admin' || user.department === 'System_Admin') {
    return 'All Campuses • University-Wide Oversight';
  }
  if (user.department === 'College_OSA') {
    return 'College OSA • Office of Student Affairs';
  }
  return 'DepEd K-12 CPC • Child Protection Committee';
}

export const CounselorBookingCalendar: React.FC<CounselorBookingCalendarProps> = ({
  currentUser,
}) => {
  const todayStr = useMemo(() => toLocalDateStr(new Date()), []);
  const initialDate = useMemo(() => new Date(), []);

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth() + 1); // 1-12
  const [selectedDate, setSelectedDate] = useState(todayStr);

  const [calendarData, setCalendarData] = useState<BookingCalendarResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [remindingId, setRemindingId] = useState<number | null>(null);

  // Modal 1: Book Conference Modal
  const [showBookModal, setShowBookModal] = useState(false);
  const [bookCaseId, setBookCaseId] = useState<number | ''>('');
  const [bookDate, setBookDate] = useState(todayStr);
  const [bookTime, setBookTime] = useState('09:00');
  const [bookVenue, setBookVenue] = useState(DEFAULT_VENUES[0]);
  const [bookReminder, setBookReminder] = useState('24,2');
  const [bookNotes, setBookNotes] = useState('');
  const [bookModalSlots, setBookModalSlots] = useState<CalendarSlot[]>([]);
  const [bookSubmitting, setBookSubmitting] = useState(false);
  const [bookError, setBookError] = useState<string | null>(null);

  // Modal 2: Reschedule Modal
  const [rescheduleTarget, setRescheduleTarget] = useState<BookingItem | null>(null);
  const [reschedDate, setReschedDate] = useState(todayStr);
  const [reschedTime, setReschedTime] = useState('10:00');
  const [reschedVenue, setReschedVenue] = useState(DEFAULT_VENUES[0]);
  const [reschedReminder, setReschedReminder] = useState('24,2');
  const [reschedReason, setReschedReason] = useState('');
  const [reschedSlots, setReschedSlots] = useState<CalendarSlot[]>([]);
  const [reschedSubmitting, setReschedSubmitting] = useState(false);
  const [reschedError, setReschedError] = useState<string | null>(null);

  // Modal 3: Cancel Modal
  const [cancelTarget, setCancelTarget] = useState<BookingItem | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelSubmitting, setCancelSubmitting] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 4500);
  }, []);

  const fetchCalendar = useCallback(
    async (year = viewYear, month = viewMonth, date = selectedDate) => {
      setLoading(true);
      setError(null);
      try {
        const data = await api.getBookingCalendar({ year, month, date });
        setCalendarData(data);
      } catch (err: any) {
        setError(err.message || 'Unable to load booking calendar.');
      } finally {
        setLoading(false);
      }
    },
    [viewYear, viewMonth, selectedDate]
  );

  useEffect(() => {
    fetchCalendar(viewYear, viewMonth, selectedDate);
  }, [fetchCalendar, viewYear, viewMonth, selectedDate]);

  // Fetch day slots dynamically inside Book modal when date changes
  useEffect(() => {
    if (!showBookModal || !bookDate) return;
    if (bookDate === selectedDate && calendarData?.slots) {
      setBookModalSlots(calendarData.slots);
      return;
    }
    const d = parseLocalDate(bookDate);
    api
      .getBookingCalendar({
        year: d.getFullYear(),
        month: d.getMonth() + 1,
        date: bookDate,
      })
      .then((res) => setBookModalSlots(res.slots || []))
      .catch(() => {});
  }, [showBookModal, bookDate, selectedDate, calendarData]);

  // Fetch day slots dynamically inside Reschedule modal when date changes
  useEffect(() => {
    if (!rescheduleTarget || !reschedDate) return;
    const d = parseLocalDate(reschedDate);
    api
      .getBookingCalendar({
        year: d.getFullYear(),
        month: d.getMonth() + 1,
        date: reschedDate,
      })
      .then((res) => setReschedSlots(res.slots || []))
      .catch(() => {});
  }, [rescheduleTarget, reschedDate]);

  const venues = useMemo(
    () =>
      calendarData?.venues && calendarData.venues.length > 0
        ? calendarData.venues
        : DEFAULT_VENUES,
    [calendarData]
  );

  const slots = calendarData?.slots || [];
  const upcomingBookings = calendarData?.upcoming_bookings || [];
  const availableCases = calendarData?.available_cases || [];
  const bookedDates = calendarData?.booked_dates || {};

  const vacantCount = useMemo(
    () => slots.filter((s) => s.is_vacant).length,
    [slots]
  );
  const imminentCount = useMemo(
    () => upcomingBookings.filter((b) => b.urgency === 'HOURS').length,
    [upcomingBookings]
  );

  // Build calendar grid cells for viewYear / viewMonth
  const calendarDays = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth - 1, 1);
    const startWeekday = firstOfMonth.getDay(); // 0=Sun
    const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells: Array<{ dateStr: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < startWeekday; i++) {
      cells.push({ dateStr: null, dayNum: null });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const mStr = String(viewMonth).padStart(2, '0');
      const dStr = String(day).padStart(2, '0');
      cells.push({ dateStr: `${viewYear}-${mStr}-${dStr}`, dayNum: day });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ dateStr: null, dayNum: null });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleGoToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth() + 1);
    setSelectedDate(toLocalDateStr(now));
  };

  const openBookModal = (prefillDate?: string, prefillTime?: string) => {
    const targetDate = prefillDate || selectedDate;
    const firstVacant = slots.find((s) => s.is_vacant)?.time_24 || '09:00';
    setBookDate(targetDate);
    setBookTime(prefillTime || firstVacant);
    setBookVenue(venues[0]);
    setBookReminder('24,2');
    setBookNotes('');
    setBookError(null);
    setBookCaseId(availableCases.length > 0 ? availableCases[0].case_id : '');
    setBookModalSlots(targetDate === selectedDate ? slots : []);
    setShowBookModal(true);
  };

  const openRescheduleModal = (booking: BookingItem) => {
    const dt = new Date(booking.conference_schedule);
    const dStr = Number.isNaN(dt.getTime()) ? selectedDate : toLocalDateStr(dt);
    const tStr = Number.isNaN(dt.getTime())
      ? '10:00'
      : `${String(dt.getHours()).padStart(2, '0')}:00`;
    setRescheduleTarget(booking);
    setReschedDate(dStr);
    setReschedTime(tStr);
    setReschedVenue(booking.venue || venues[0]);
    setReschedReminder(booking.reminder_lead_hours || '24,2');
    setReschedReason('');
    setReschedError(null);
  };

  const openCancelModal = (booking: BookingItem) => {
    setCancelTarget(booking);
    setCancelReason('');
    setCancelError(null);
  };

  const notifyBellRefresh = () => {
    window.dispatchEvent(new Event('bravespace:notifications-refresh'));
  };

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookCaseId || !bookDate || !bookTime) {
      setBookError('Please select a case, date, and time slot.');
      return;
    }
    setBookSubmitting(true);
    setBookError(null);
    try {
      const isoSchedule = `${bookDate}T${bookTime}:00`;
      await api.createBooking({
        case_id: Number(bookCaseId),
        conference_schedule: isoSchedule,
        venue: bookVenue,
        reminder_lead_hours: bookReminder,
        notes: bookNotes.trim() || undefined,
      });
      setShowBookModal(false);
      const parsed = parseLocalDate(bookDate);
      setViewYear(parsed.getFullYear());
      setViewMonth(parsed.getMonth() + 1);
      setSelectedDate(bookDate);
      await fetchCalendar(parsed.getFullYear(), parsed.getMonth() + 1, bookDate);
      notifyBellRefresh();
      showToast('success', 'Conference booked! Reminders queued for both student and counselor.');
    } catch (err: any) {
      setBookError(err.message || 'Unable to book this slot. Please try another time.');
    } finally {
      setBookSubmitting(false);
    }
  };

  const handleRescheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget || !reschedDate || !reschedTime) return;
    setReschedSubmitting(true);
    setReschedError(null);
    try {
      const isoSchedule = `${reschedDate}T${reschedTime}:00`;
      await api.rescheduleBooking(rescheduleTarget.mediation_id, {
        conference_schedule: isoSchedule,
        venue: reschedVenue,
        reminder_lead_hours: reschedReminder,
        reason: reschedReason.trim() || undefined,
      });
      setRescheduleTarget(null);
      const parsed = parseLocalDate(reschedDate);
      setViewYear(parsed.getFullYear());
      setViewMonth(parsed.getMonth() + 1);
      setSelectedDate(reschedDate);
      await fetchCalendar(parsed.getFullYear(), parsed.getMonth() + 1, reschedDate);
      notifyBellRefresh();
      showToast('success', 'Conference rescheduled and updated notifications sent.');
    } catch (err: any) {
      setReschedError(err.message || 'Unable to reschedule to this time slot.');
    } finally {
      setReschedSubmitting(false);
    }
  };

  const handleCancelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelTarget) return;
    setCancelSubmitting(true);
    setCancelError(null);
    try {
      await api.cancelBooking(cancelTarget.mediation_id, cancelReason.trim() || undefined);
      setCancelTarget(null);
      await fetchCalendar(viewYear, viewMonth, selectedDate);
      notifyBellRefresh();
      showToast('success', 'Conference cancelled. The time slot is now Vacant again.');
    } catch (err: any) {
      setCancelError(err.message || 'Failed to cancel booking.');
    } finally {
      setCancelSubmitting(false);
    }
  };

  const handleSendReminder = async (booking: BookingItem) => {
    setRemindingId(booking.mediation_id);
    try {
      const leadLabel =
        booking.urgency === 'HOURS'
          ? `Reminder: ${booking.countdown_label}`
          : `Upcoming Reminder: ${booking.countdown_label}`;
      await api.sendBookingReminder(booking.mediation_id, leadLabel);
      notifyBellRefresh();
      showToast(
        'success',
        `Reminder dispatched for ${booking.anonymous_token} (${booking.countdown_label}).`
      );
    } catch (err: any) {
      showToast('error', err.message || 'Failed to send reminder.');
    } finally {
      setRemindingId(null);
    }
  };

  const modalSlotOptions = useMemo(() => {
    if (bookModalSlots.length > 0) return bookModalSlots;
    return [
      '08:00',
      '09:00',
      '10:00',
      '11:00',
      '13:00',
      '14:00',
      '15:00',
      '16:00',
    ].map((t) => ({
      time_24: t,
      label: `${parseInt(t, 10) > 12 ? parseInt(t, 10) - 12 : parseInt(t, 10)}:00 ${
        parseInt(t, 10) >= 12 ? 'PM' : 'AM'
      }`,
      iso_datetime: `${bookDate}T${t}:00`,
      is_vacant: true,
      booking: null,
    }));
  }, [bookModalSlots, bookDate]);

  const reschedSlotOptions = useMemo(() => {
    if (reschedSlots.length > 0) return reschedSlots;
    return [
      '08:00',
      '09:00',
      '10:00',
      '11:00',
      '13:00',
      '14:00',
      '15:00',
      '16:00',
    ].map((t) => ({
      time_24: t,
      label: `${parseInt(t, 10) > 12 ? parseInt(t, 10) - 12 : parseInt(t, 10)}:00 ${
        parseInt(t, 10) >= 12 ? 'PM' : 'AM'
      }`,
      iso_datetime: `${reschedDate}T${t}:00`,
      is_vacant: true,
      booking: null,
    }));
  }, [reschedSlots, reschedDate]);

  return (
    <div className="space-y-6 animate-fade-in pb-8">
      {/* Inline Toast Feedback */}
      {toast && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs font-bold flex items-center justify-between gap-3 liquid-glass animate-modal-pop ${
            toast.type === 'success'
              ? 'border-emerald-400/60 text-emerald-800 dark:text-emerald-200'
              : 'border-rose-400/60 text-rose-800 dark:text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* HEADER CARD */}
      <div className="relative overflow-hidden rounded-3xl liquid-glass p-5 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-20 w-72 h-72 rounded-full bg-gradient-to-br from-sky-400/20 via-indigo-400/15 to-emerald-400/15 blur-3xl"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full neu-pill text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
              <ShieldCheck className="w-3.5 h-3.5 text-sky-500" />
              <span>{getDepartmentScopeLabel(currentUser)}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Conference Booking &amp; Schedule
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              Check vacant guidance slots, schedule private restorative conferences, reschedule or cancel sessions, and dispatch days/hours-before reminders.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => fetchCalendar(viewYear, viewMonth, selectedDate)}
              className="px-3.5 py-2.5 rounded-2xl neu-pill text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 btn-tactile"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-sky-500 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>

            <button
              type="button"
              onClick={() => openBookModal()}
              className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-sky-500/25 btn-tactile"
            >
              <Plus className="w-4 h-4" />
              New Booking
            </button>
          </div>
        </div>

        {/* Quick Stats Strip */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6">
          <div className="p-4 rounded-2xl neu-card flex items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                Upcoming Sessions
              </span>
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5 block">
                {upcomingBookings.length}
              </span>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <CalendarIcon className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-2xl neu-card flex items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                {selectedDate === todayStr ? 'Vacant Slots Today' : 'Vacant Slots (Selected Day)'}
              </span>
              <span className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                {vacantCount}
                <span className="text-xs font-semibold text-slate-400 ml-1">
                  / {slots.length || 8}
                </span>
              </span>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-2xl neu-card flex items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                Imminent Reminders (&lt;24h)
              </span>
              <span className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-0.5 block">
                {imminentCount}
              </span>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl liquid-glass border-rose-400/60 p-4 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* MAIN TWO-COLUMN WORKSPACE: MONTHLY CALENDAR + DAILY VACANT SLOTS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: INTERACTIVE MONTHLY CALENDAR */}
        <div className="lg:col-span-5 rounded-3xl liquid-glass p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white leading-tight">
                {MONTH_NAMES[viewMonth - 1]} {viewYear}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Select a date to inspect vacant slots
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="w-8 h-8 rounded-xl neu-pill flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-sky-600 btn-tactile"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleGoToday}
                className="px-2.5 h-8 rounded-xl neu-pill text-[11px] font-bold text-sky-700 dark:text-sky-300 btn-tactile"
              >
                Today
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                className="w-8 h-8 rounded-xl neu-pill flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-sky-600 btn-tactile"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 py-1"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Day Cells */}
          <div className="grid grid-cols-7 gap-1.5">
            {calendarDays.map((cell, idx) => {
              if (!cell.dateStr || cell.dayNum === null) {
                return <div key={`empty-${idx}`} className="h-11 sm:h-12" />;
              }

              const count = bookedDates[cell.dateStr] || 0;
              const isSelected = cell.dateStr === selectedDate;
              const isToday = cell.dateStr === todayStr;

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateStr!)}
                  className={`relative h-11 sm:h-12 rounded-2xl flex flex-col items-center justify-center transition-all text-xs font-bold btn-tactile ${
                    isSelected
                      ? 'bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-lg shadow-sky-500/30'
                      : isToday
                      ? 'neu-card ring-2 ring-sky-400/70 text-sky-700 dark:text-sky-300'
                      : 'neu-inset hover:bg-white/70 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <span>{cell.dayNum}</span>
                  <div className="flex items-center gap-0.5 mt-0.5 h-1.5">
                    {count > 0 ? (
                      Array.from({ length: Math.min(count, 3) }).map((_, dotIdx) => (
                        <span
                          key={dotIdx}
                          className={`w-1.5 h-1.5 rounded-full ${
                            isSelected ? 'bg-amber-300' : 'bg-indigo-500 dark:bg-sky-400'
                          }`}
                        />
                      ))
                    ) : (
                      <span
                        className={`w-1 h-1 rounded-full ${
                          isSelected ? 'bg-white/40' : 'bg-emerald-500/50'
                        }`}
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Calendar Legend */}
          <div className="pt-3 border-t border-white/40 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <span className="w-2 h-2 rounded-full bg-indigo-500 dark:bg-sky-400" />
                Booked
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Vacant
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <span className="w-2.5 h-2.5 rounded-md border-2 border-sky-400" />
                Today
              </span>
            </div>
            <span className="font-mono text-[10px]">
              {Object.keys(bookedDates).length} active day{Object.keys(bookedDates).length === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        {/* RIGHT COLUMN: DAILY TIME-SLOT AVAILABILITY CHECKER */}
        <div className="lg:col-span-7 rounded-3xl liquid-glass p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/40 dark:border-white/10">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-600 dark:text-sky-400 block">
                Daily Slot Availability Checker
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-tight mt-0.5">
                {formatReadableDate(selectedDate)}
              </h2>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-center">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/40 text-[11px] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                {vacantCount} Vacant
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-400/40 text-[11px] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                {Math.max(0, slots.length - vacantCount)} Booked
              </span>
            </div>
          </div>

          {loading && slots.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <RefreshCw className="w-6 h-6 text-sky-500 animate-spin mx-auto" />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Checking daily slot availability...
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {slots.map((slot) => {
                const booking = slot.booking;
                if (slot.is_vacant || !booking) {
                  return (
                    <div
                      key={slot.time_24}
                      className="p-3.5 rounded-2xl neu-inset flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all hover:border-emerald-400/40 border border-transparent"
                    >
                      <div className="flex items-center gap-3">
                        <div className="px-3 py-1.5 rounded-xl neu-pill font-mono text-xs font-extrabold text-slate-800 dark:text-slate-100 shrink-0 min-w-[88px] text-center">
                          {slot.label}
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/40 text-[11px] font-extrabold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Vacant
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            Available for private guidance conference
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openBookModal(selectedDate, slot.time_24)}
                        className="self-start sm:self-center px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-emerald-500/20 btn-tactile shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Book Slot
                      </button>
                    </div>
                  );
                }

                return (
                  <div
                    key={slot.time_24}
                    className="p-4 rounded-2xl neu-card border border-indigo-400/30 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="px-3 py-1.5 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white font-mono text-xs font-extrabold shrink-0 min-w-[88px] text-center shadow-sm">
                          {slot.label}
                        </div>

                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded-lg bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-400/40">
                              {booking.anonymous_token}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-extrabold ${getUrgencyBadgeClass(
                                booking.urgency
                              )}`}
                            >
                              <Clock className="w-2.5 h-2.5" />
                              {booking.countdown_label}
                            </span>
                          </div>

                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {booking.case_title || `${booking.bullying_type} Incident Conference`}
                          </p>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-indigo-500 shrink-0" />
                              {booking.venue}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Bell className="w-3 h-3 text-amber-500 shrink-0" />
                              {formatReminderLeadText(booking.reminder_lead_hours)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Slot Quick Actions */}
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openRescheduleModal(booking)}
                          className="px-2.5 py-1.5 rounded-xl neu-pill text-[11px] font-bold text-indigo-700 dark:text-indigo-300 hover:border-indigo-400/60 flex items-center gap-1 btn-tactile"
                        >
                          <CalendarClock className="w-3 h-3" />
                          Reschedule
                        </button>

                        <button
                          type="button"
                          disabled={remindingId === booking.mediation_id}
                          onClick={() => handleSendReminder(booking)}
                          className="px-2.5 py-1.5 rounded-xl neu-pill text-[11px] font-bold text-amber-700 dark:text-amber-300 hover:border-amber-400/60 flex items-center gap-1 btn-tactile disabled:opacity-50"
                        >
                          {remindingId === booking.mediation_id ? (
                            <RefreshCw className="w-3 h-3 animate-spin" />
                          ) : (
                            <Send className="w-3 h-3" />
                          )}
                          Remind
                        </button>

                        <button
                          type="button"
                          onClick={() => openCancelModal(booking)}
                          className="px-2.5 py-1.5 rounded-xl neu-pill text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:border-rose-400/60 flex items-center gap-1 btn-tactile"
                        >
                          <CalendarX2 className="w-3 h-3" />
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM SECTION: UPCOMING SCHEDULED CONFERENCES & REMINDERS */}
      <div className="rounded-3xl liquid-glass p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/40 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-indigo-500 to-sky-600 text-white flex items-center justify-center shadow-md shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-tight">
                Upcoming Scheduled Conferences &amp; Reminders
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Live countdowns with automatic days-before and hours-before alerts for students and counselors
              </p>
            </div>
          </div>
          <span className="self-start sm:self-center text-xs font-mono font-bold px-3 py-1 rounded-full neu-pill text-sky-700 dark:text-sky-300">
            {upcomingBookings.length} Active
          </span>
        </div>

        {upcomingBookings.length === 0 ? (
          <div className="py-10 text-center space-y-2.5 rounded-2xl neu-inset">
            <Sparkles className="w-6 h-6 text-sky-500 mx-auto" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              No upcoming conferences scheduled yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Select any vacant slot above or click &ldquo;+ New Booking&rdquo; to schedule a restorative conference.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {upcomingBookings.map((booking) => (
              <div
                key={booking.mediation_id}
                className="p-4 rounded-2xl neu-card space-y-3 flex flex-col justify-between border border-white/60 dark:border-white/10"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-extrabold px-2.5 py-0.5 rounded-full neu-pill text-sky-700 dark:text-sky-300">
                        {booking.anonymous_token}
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {booking.bullying_type}
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-extrabold shrink-0 ${getUrgencyBadgeClass(
                        booking.urgency
                      )}`}
                    >
                      <Clock className="w-3 h-3" />
                      {booking.countdown_label}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                      {booking.case_title || `${booking.bullying_type} Bullying Conference`}
                    </h4>
                    <div className="mt-1.5 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                      <div className="flex items-center gap-1.5">
                        <CalendarIcon className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                        <span className="font-semibold">
                          {formatBookingDateTime(booking.conference_schedule)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        <span>{booking.venue}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-400/30 text-[11px] font-bold">
                      <Bell className="w-3 h-3" />
                      Reminders: {formatReminderLeadText(booking.reminder_lead_hours)}
                    </span>
                    {booking.counselor_name && (
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 px-2 py-1 rounded-xl neu-inset font-medium">
                        {booking.counselor_name}
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200/60 dark:border-slate-700/50 flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => openRescheduleModal(booking)}
                    className="px-3 py-1.5 rounded-xl neu-pill text-xs font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5 btn-tactile"
                  >
                    <CalendarClock className="w-3.5 h-3.5" />
                    Reschedule
                  </button>
                  <button
                    type="button"
                    disabled={remindingId === booking.mediation_id}
                    onClick={() => handleSendReminder(booking)}
                    className="px-3 py-1.5 rounded-xl neu-pill text-xs font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1.5 btn-tactile disabled:opacity-50"
                  >
                    {remindingId === booking.mediation_id ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    Send Reminder
                  </button>
                  <button
                    type="button"
                    onClick={() => openCancelModal(booking)}
                    className="px-3 py-1.5 rounded-xl neu-pill text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5 btn-tactile"
                  >
                    <CalendarX2 className="w-3.5 h-3.5" />
                    Cancel
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL 1: BOOK CONFERENCE MODAL (PORTALED) */}
      {showBookModal &&
        createPortal(
          <div className="fixed inset-0 z-[9999] bg-slate-950/60 backdrop-blur-lg flex items-center justify-center p-3 sm:p-4 animate-backdrop overflow-y-auto">
            <div className="relative w-full max-w-lg my-auto rounded-3xl liquid-glass shadow-[0_32px_90px_-16px_rgba(15,23,42,0.45)] p-6 space-y-4 text-xs text-slate-900 dark:text-slate-100 animate-modal-pop">
              <div className="flex items-center justify-between pb-3 border-b border-white/50 dark:border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-md shrink-0">
                    <CalendarIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm leading-tight">
                      Book Restorative Conference
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Notifies both student (anonymously) &amp; counselor with lead-time reminders
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBookModal(false)}
                  className="w-8 h-8 rounded-xl neu-pill flex items-center justify-center text-slate-500 hover:text-rose-600 btn-tactile"
                  aria-label="Close booking modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {bookError && (
                <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-400/50 text-rose-700 dark:text-rose-300 font-semibold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                  <span>{bookError}</span>
                </div>
              )}

              <form onSubmit={handleCreateBooking} className="space-y-3.5">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Active Case Token
                  </label>
                  <select
                    required
                    value={bookCaseId}
                    onChange={(e) => setBookCaseId(e.target.value ? Number(e.target.value) : '')}
                    className="w-full px-3.5 py-2.5 rounded-xl pro-input text-xs"
                  >
                    <option value="">-- Select a case in your jurisdiction --</option>
                    {availableCases.map((c) => (
                      <option key={c.case_id} value={c.case_id}>
                        {c.anonymous_token} • {c.bullying_type} ({c.case_status})
                        {c.has_active_booking ? ' [Has Booking]' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Conference Date
                    </label>
                    <input
                      type="date"
                      required
                      value={bookDate}
                      onChange={(e) => setBookDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl pro-input text-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Time Slot (Vacant Check)
                    </label>
                    <select
                      required
                      value={bookTime}
                      onChange={(e) => setBookTime(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl pro-input text-xs"
                    >
                      {modalSlotOptions.map((s) => (
                        <option key={s.time_24} value={s.time_24}>
                          {s.label} {s.is_vacant ? '— Vacant' : `— Booked (${s.booking?.anonymous_token || 'Occupied'})`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Private Venue / Room
                  </label>
                  <select
                    value={bookVenue}
                    onChange={(e) => setBookVenue(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl pro-input text-xs"
                  >
                    {venues.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Reminder Lead Times (Days &amp; Hours Before)
                  </label>
                  <select
                    value={bookReminder}
                    onChange={(e) => setBookReminder(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl pro-input text-xs"
                  >
                    {REMINDER_PRESETS.map((preset) => (
                      <option key={preset.value} value={preset.value}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Preparation Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Discreet room entry via side corridor; bring restorative readiness checklist."
                    value={bookNotes}
                    onChange={(e) => setBookNotes(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl pro-input text-xs resize-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-white/40 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setShowBookModal(false)}
                    className="px-4 py-2 rounded-xl neu-pill text-slate-600 dark:text-slate-300 font-bold btn-tactile"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={bookSubmitting || !bookCaseId}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold shadow-md shadow-sky-500/25 disabled:opacity-40 btn-tactile flex items-center gap-1.5"
                  >
                    {bookSubmitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                    {bookSubmitting ? 'Booking...' : 'Confirm Booking'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* MODAL 2: RESCHEDULE CONFERENCE MODAL (PORTALED) */}
      {rescheduleTarget &&
        createPortal(
          <div className="fixed inset-0 z-[9999] bg-slate-950/60 backdrop-blur-lg flex items-center justify-center p-3 sm:p-4 animate-backdrop overflow-y-auto">
            <div className="relative w-full max-w-lg my-auto rounded-3xl liquid-glass shadow-[0_32px_90px_-16px_rgba(15,23,42,0.45)] p-6 space-y-4 text-xs text-slate-900 dark:text-slate-100 animate-modal-pop">
              <div className="flex items-center justify-between pb-3 border-b border-white/50 dark:border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center shadow-md shrink-0">
                    <CalendarClock className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm leading-tight">
                      Reschedule Conference
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                      {rescheduleTarget.anonymous_token} • Currently {formatBookingDateTime(rescheduleTarget.conference_schedule)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRescheduleTarget(null)}
                  className="w-8 h-8 rounded-xl neu-pill flex items-center justify-center text-slate-500 hover:text-rose-600 btn-tactile"
                  aria-label="Close reschedule modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {reschedError && (
                <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-400/50 text-rose-700 dark:text-rose-300 font-semibold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                  <span>{reschedError}</span>
                </div>
              )}

              <form onSubmit={handleRescheduleSubmit} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      New Date
                    </label>
                    <input
                      type="date"
                      required
                      value={reschedDate}
                      onChange={(e) => setReschedDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl pro-input text-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      New Time Slot
                    </label>
                    <select
                      required
                      value={reschedTime}
                      onChange={(e) => setReschedTime(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl pro-input text-xs"
                    >
                      {reschedSlotOptions.map((s) => {
                        const isSelf =
                          s.booking?.mediation_id === rescheduleTarget.mediation_id;
                        const statusText = isSelf
                          ? 'Current Slot'
                          : s.is_vacant
                          ? 'Vacant'
                          : `Booked (${s.booking?.anonymous_token || 'Occupied'})`;
                        return (
                          <option key={s.time_24} value={s.time_24}>
                            {s.label} — {statusText}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Private Venue / Room
                  </label>
                  <select
                    value={reschedVenue}
                    onChange={(e) => setReschedVenue(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl pro-input text-xs"
                  >
                    {venues.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Reminder Timing
                  </label>
                  <select
                    value={reschedReminder}
                    onChange={(e) => setReschedReminder(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl pro-input text-xs"
                  >
                    {REMINDER_PRESETS.map((preset) => (
                      <option key={preset.value} value={preset.value}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Reason for Rescheduling (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Adjusted to avoid student exam conflict"
                    value={reschedReason}
                    onChange={(e) => setReschedReason(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl pro-input text-xs"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-white/40 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setRescheduleTarget(null)}
                    className="px-4 py-2 rounded-xl neu-pill text-slate-600 dark:text-slate-300 font-bold btn-tactile"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={reschedSubmitting}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-bold shadow-md shadow-indigo-500/25 disabled:opacity-40 btn-tactile flex items-center gap-1.5"
                  >
                    {reschedSubmitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                    {reschedSubmitting ? 'Saving...' : 'Save New Schedule'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* MODAL 3: CANCEL CONFERENCE MODAL (PORTALED) */}
      {cancelTarget &&
        createPortal(
          <div className="fixed inset-0 z-[9999] bg-slate-950/60 backdrop-blur-lg flex items-center justify-center p-3 sm:p-4 animate-backdrop overflow-y-auto">
            <div className="relative w-full max-w-md my-auto rounded-3xl liquid-glass shadow-[0_32px_90px_-16px_rgba(15,23,42,0.45)] p-6 space-y-4 text-xs text-slate-900 dark:text-slate-100 animate-modal-pop">
              <div className="flex items-center justify-between pb-3 border-b border-white/50 dark:border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-rose-500 to-red-600 text-white flex items-center justify-center shadow-md shrink-0">
                    <CalendarX2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm leading-tight">
                      Cancel Scheduled Conference
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                      {cancelTarget.anonymous_token}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCancelTarget(null)}
                  className="w-8 h-8 rounded-xl neu-pill flex items-center justify-center text-slate-500 hover:text-rose-600 btn-tactile"
                  aria-label="Close cancel modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3.5 rounded-2xl neu-inset space-y-1">
                <div className="font-bold text-slate-800 dark:text-slate-100">
                  {formatBookingDateTime(cancelTarget.conference_schedule)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <MapPin className="w-3 h-3 text-indigo-500" />
                  {cancelTarget.venue}
                </div>
              </div>

              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                Cancelling will immediately reopen this time slot as <strong>Vacant</strong> and send a cancellation notice to both the student and counselor.
              </p>

              {cancelError && (
                <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-400/50 text-rose-700 dark:text-rose-300 font-semibold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                  <span>{cancelError}</span>
                </div>
              )}

              <form onSubmit={handleCancelSubmit} className="space-y-3.5">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Cancellation Reason (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Student requested postponement until next week"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl pro-input text-xs resize-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-white/40 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setCancelTarget(null)}
                    className="px-4 py-2 rounded-xl neu-pill text-slate-600 dark:text-slate-300 font-bold btn-tactile"
                  >
                    Keep Booking
                  </button>
                  <button
                    type="submit"
                    disabled={cancelSubmitting}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-400 hover:to-red-500 text-white font-bold shadow-md shadow-rose-500/25 disabled:opacity-40 btn-tactile flex items-center gap-1.5"
                  >
                    {cancelSubmitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                    {cancelSubmitting ? 'Cancelling...' : 'Confirm Cancellation'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
