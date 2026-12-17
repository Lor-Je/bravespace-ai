"""
Conference Booking Notification & Countdown Service.
Handles human-readable Days/Hours countdown calculations, dual Student + Counselor
conference notifications (SCHEDULED, RESCHEDULED, CANCELLED, REMINDER_DAYS, REMINDER_HOURS),
automatic live lead-time reminders, and non-PII system feed updates.
"""
from datetime import datetime, timezone
from typing import List, Optional, Tuple, Dict, Any
from sqlalchemy.orm import Session
from app.database.models import Case, MediationSession, ConferenceNotification, CaseMessage


DEFAULT_VENUE = "UC Main Guidance Office - Room 204"
DEFAULT_REMINDER_LEAD_HOURS = "24,2"


def ensure_utc(dt: Optional[datetime]) -> Optional[datetime]:
    """Normalizes naive or timezone-aware datetimes to UTC-aware datetime."""
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def to_naive_utc(dt: Optional[datetime]) -> Optional[datetime]:
    """Normalizes datetimes to naive UTC for clean SQLite & PostgreSQL storage/comparison."""
    aware = ensure_utc(dt)
    return aware.replace(tzinfo=None) if aware else None


def compute_countdown(conference_dt: Optional[datetime]) -> Tuple[str, str]:
    """
    Computes a human-readable countdown label and urgency tier for a scheduled conference.

    Returns:
        (countdown_label, urgency)
        urgency is one of: "HOURS" (<24h), "DAYS" (1-7d), "UPCOMING" (>7d), or "PAST".
    """
    if conference_dt is None:
        return ("Not scheduled", "UPCOMING")

    now_utc = datetime.now(timezone.utc)
    conf_utc = ensure_utc(conference_dt)
    delta_seconds = (conf_utc - now_utc).total_seconds()

    if delta_seconds < -1800:
        return ("Completed / Past", "PAST")

    if delta_seconds <= 0:
        return ("Starting now", "HOURS")

    total_minutes = max(1, int(delta_seconds // 60))
    total_hours = delta_seconds / 3600.0

    if total_hours < 1.0:
        unit = "minute" if total_minutes == 1 else "minutes"
        return (f"In {total_minutes} {unit}", "HOURS")

    if total_hours < 24.0:
        hrs = int(delta_seconds // 3600)
        mins = int((delta_seconds % 3600) // 60)
        if hrs < 6 and mins >= 10:
            hr_unit = "hr" if hrs == 1 else "hrs"
            return (f"In {hrs} {hr_unit}, {mins} min", "HOURS")
        hr_unit = "hour" if hrs == 1 else "hours"
        return (f"In {hrs} {hr_unit}", "HOURS")

    days = int(delta_seconds // 86400)
    rem_hours = int((delta_seconds % 86400) // 3600)
    day_unit = "day" if days == 1 else "days"

    if days <= 7:
        if rem_hours > 0:
            hr_unit = "hour" if rem_hours == 1 else "hours"
            return (f"In {days} {day_unit}, {rem_hours} {hr_unit}", "DAYS")
        return (f"In {days} {day_unit}", "DAYS")

    return (f"In {days} days", "UPCOMING")


def parse_reminder_lead_hours(lead_str: Optional[str]) -> List[int]:
    """Parses comma-separated lead hours string (e.g. '48,24,2') into sorted descending ints."""
    raw = (lead_str or DEFAULT_REMINDER_LEAD_HOURS).strip()
    parsed: List[int] = []
    for part in raw.split(","):
        part = part.strip()
        if not part:
            continue
        try:
            val = int(part)
            if 1 <= val <= 336 and val not in parsed:
                parsed.append(val)
        except ValueError:
            continue
    if not parsed:
        return [24, 2]
    return sorted(parsed, reverse=True)


def format_lead_hours_label(hours: int) -> Tuple[str, str]:
    """
    Converts numeric lead hours to (human_label, event_type).
    >= 24 hours -> REMINDER_DAYS, < 24 hours -> REMINDER_HOURS.
    """
    if hours >= 48 and hours % 24 == 0:
        days = hours // 24
        return (f"{days} days before", "REMINDER_DAYS")
    if hours == 24:
        return ("24 hours before", "REMINDER_DAYS")
    if hours > 24:
        days = hours // 24
        return (f"{days} day{'s' if days != 1 else ''} before", "REMINDER_DAYS")
    unit = "hour" if hours == 1 else "hours"
    return (f"{hours} {unit} before", "REMINDER_HOURS")


def format_schedule_display(dt: Optional[datetime]) -> str:
    if dt is None:
        return "TBD"
    return dt.strftime("%b %d, %Y at %I:%M %p")


def serialize_notification(n: ConferenceNotification) -> Dict[str, Any]:
    return {
        "notification_id": n.notification_id,
        "recipient_role": n.recipient_role,
        "user_id": n.user_id,
        "case_id": n.case_id,
        "report_id": n.report_id,
        "anonymous_token": n.anonymous_token,
        "mediation_id": n.mediation_id,
        "event_type": n.event_type,
        "title": n.title,
        "message": n.message,
        "conference_schedule": n.conference_schedule.isoformat() if n.conference_schedule else None,
        "venue": n.venue,
        "lead_time_label": n.lead_time_label,
        "is_read": bool(n.is_read),
        "created_at": n.created_at.isoformat() if n.created_at else datetime.now(timezone.utc).isoformat(),
    }


def create_conference_notifications(
    db: Session,
    case: Case,
    session: MediationSession,
    event_type: str,
    actor_name: str,
    reason: Optional[str] = None,
    lead_time_label: Optional[str] = None,
    post_system_message: bool = True,
) -> List[ConferenceNotification]:
    """
    Creates privacy-safe conference notifications and lead-time reminders (days & hours before)
    for BOTH STUDENT and COUNSELOR, and posts a concise SYSTEM message to CaseMessage
    (never exposing student PII).
    """
    report = case.report
    token = report.anonymous_token
    venue = (session.venue or DEFAULT_VENUE).strip()
    sched = session.conference_schedule
    sched_str = format_schedule_display(sched)
    counselor_user_id = session.counselor_id or case.assigned_counselor_id
    countdown_label, urgency = compute_countdown(sched)
    lead_hours_list = parse_reminder_lead_hours(session.reminder_lead_hours)
    lead_labels = [format_lead_hours_label(h)[0] for h in lead_hours_list]
    lead_summary = " & ".join(lead_labels)

    created: List[ConferenceNotification] = []

    if event_type == "SCHEDULED":
        student_title = "Guidance Conference Scheduled"
        student_msg = (
            f"Your confidential guidance conference for case {token} is scheduled for "
            f"{sched_str} at {venue} ({countdown_label}). Active reminders: {lead_summary}."
        )
        counselor_title = f"Conference Booked — {token}"
        counselor_msg = (
            f"{actor_name} scheduled a conference for case {token} on {sched_str} "
            f"at {venue} ({countdown_label}). Reminders set: {lead_summary}."
        )
        sys_text = (
            f"Conference Scheduled: A private guidance conference has been booked for {sched_str} "
            f"at {venue}. Reminders are active ({lead_summary})."
        )
        primary_lead = countdown_label

    elif event_type == "RESCHEDULED":
        # Mark superseded unread reminders for this mediation session as read
        db.query(ConferenceNotification).filter(
            ConferenceNotification.mediation_id == session.mediation_id,
            ConferenceNotification.event_type.in_(["REMINDER_DAYS", "REMINDER_HOURS"]),
            ConferenceNotification.is_read == False,
        ).update({"is_read": True}, synchronize_session=False)

        reason_suffix = f" Reason: {reason.strip()}." if (reason and reason.strip()) else ""
        student_title = "Conference Rescheduled"
        student_msg = (
            f"Your confidential guidance conference for case {token} has been moved to "
            f"{sched_str} at {venue} ({countdown_label}).{reason_suffix} Reminders updated: {lead_summary}."
        )
        counselor_title = f"Conference Rescheduled — {token}"
        counselor_msg = (
            f"{actor_name} rescheduled case {token} to {sched_str} at {venue} ({countdown_label}).{reason_suffix}"
        )
        sys_text = (
            f"Conference Rescheduled: Your guidance conference is now set for {sched_str} "
            f"at {venue}.{reason_suffix}"
        )
        primary_lead = countdown_label

    elif event_type == "CANCELLED":
        # Clear unread reminders for the cancelled session
        db.query(ConferenceNotification).filter(
            ConferenceNotification.mediation_id == session.mediation_id,
            ConferenceNotification.event_type.in_(["REMINDER_DAYS", "REMINDER_HOURS"]),
            ConferenceNotification.is_read == False,
        ).update({"is_read": True}, synchronize_session=False)

        reason_text = reason.strip() if (reason and reason.strip()) else "Schedule updated by Guidance Office"
        student_title = "Conference Cancelled"
        student_msg = (
            f"The conference previously set for {sched_str} at {venue} (case {token}) "
            f"has been cancelled. Note: {reason_text}. Your counselor will coordinate a new slot if needed."
        )
        counselor_title = f"Conference Cancelled — {token}"
        counselor_msg = (
            f"{actor_name} cancelled the {sched_str} conference at {venue} for case {token}. "
            f"Reason: {reason_text}. Slot is now vacant."
        )
        sys_text = (
            f"Conference Cancelled: The session scheduled for {sched_str} at {venue} has been cancelled "
            f"({reason_text})."
        )
        primary_lead = "Cancelled"

    elif event_type in ("REMINDER_DAYS", "REMINDER_HOURS"):
        resolved_lead = (lead_time_label or "").strip() or countdown_label
        is_hours = event_type == "REMINDER_HOURS"
        student_title = "Upcoming Conference Reminder (Hours Away)" if is_hours else "Upcoming Conference Reminder"
        student_msg = (
            f"Reminder ({resolved_lead}): Your confidential conference for case {token} is on "
            f"{sched_str} at {venue}."
        )
        counselor_title = f"Conference Reminder ({resolved_lead}) — {token}"
        counselor_msg = (
            f"Reminder ({resolved_lead}): Scheduled session for case {token} on "
            f"{sched_str} at {venue}."
        )
        sys_text = (
            f"Conference Reminder ({resolved_lead}): Your private conference is scheduled for "
            f"{sched_str} at {venue}."
        )
        primary_lead = resolved_lead

    else:
        student_title = "Conference Update"
        student_msg = f"Update for case {token}: Conference on {sched_str} at {venue}."
        counselor_title = f"Conference Update — {token}"
        counselor_msg = f"Update for case {token} by {actor_name}: {sched_str} at {venue}."
        sys_text = f"Conference Update: {sched_str} at {venue}."
        primary_lead = countdown_label

    # Primary notifications for both STUDENT and COUNSELOR
    student_notif = ConferenceNotification(
        recipient_role="STUDENT",
        user_id=None,
        case_id=case.case_id,
        report_id=report.report_id,
        anonymous_token=token,
        mediation_id=session.mediation_id,
        event_type=event_type,
        title=student_title,
        message=student_msg,
        conference_schedule=sched,
        venue=venue,
        lead_time_label=primary_lead,
        is_read=False,
    )
    counselor_notif = ConferenceNotification(
        recipient_role="COUNSELOR",
        user_id=counselor_user_id,
        case_id=case.case_id,
        report_id=report.report_id,
        anonymous_token=token,
        mediation_id=session.mediation_id,
        event_type=event_type,
        title=counselor_title,
        message=counselor_msg,
        conference_schedule=sched,
        venue=venue,
        lead_time_label=primary_lead,
        is_read=False,
    )
    db.add(student_notif)
    db.add(counselor_notif)
    created.extend([student_notif, counselor_notif])

    # When booking or rescheduling, also queue lead-time reminders (days & hours before) for BOTH parties
    if event_type in ("SCHEDULED", "RESCHEDULED") and sched is not None:
        for lead_h in lead_hours_list[:3]:
            lbl, rem_type = format_lead_hours_label(lead_h)
            s_rem = ConferenceNotification(
                recipient_role="STUDENT",
                user_id=None,
                case_id=case.case_id,
                report_id=report.report_id,
                anonymous_token=token,
                mediation_id=session.mediation_id,
                event_type=rem_type,
                title=f"Scheduled Reminder ({lbl})",
                message=(
                    f"Heads-up ({lbl}): Confidential conference for case {token} is set for "
                    f"{sched_str} at {venue}."
                ),
                conference_schedule=sched,
                venue=venue,
                lead_time_label=lbl,
                is_read=False,
            )
            c_rem = ConferenceNotification(
                recipient_role="COUNSELOR",
                user_id=counselor_user_id,
                case_id=case.case_id,
                report_id=report.report_id,
                anonymous_token=token,
                mediation_id=session.mediation_id,
                event_type=rem_type,
                title=f"Reminder ({lbl}) — {token}",
                message=(
                    f"Heads-up ({lbl}): Conference for case {token} is set for "
                    f"{sched_str} at {venue}."
                ),
                conference_schedule=sched,
                venue=venue,
                lead_time_label=lbl,
                is_read=False,
            )
            db.add(s_rem)
            db.add(c_rem)
            created.extend([s_rem, c_rem])

    if post_system_message:
        sys_msg = CaseMessage(
            report_id=report.report_id,
            sender_type="SYSTEM",
            sender_name="Guidance Scheduling Desk",
            message_text=sys_text,
        )
        db.add(sys_msg)

    return created


def ensure_upcoming_auto_reminders(
    db: Session,
    sessions: List[MediationSession],
    recipient_role: str,
) -> int:
    """
    Idempotently creates live Days-before (<= 72h) and Hours-before (<= 6h)
    reminders for active SCHEDULED sessions if not already present.
    """
    now_utc = datetime.now(timezone.utc)
    added = 0

    for sess in sessions:
        if (sess.status or "").upper() != "SCHEDULED" or not sess.conference_schedule:
            continue
        case = sess.case_parent
        if not case or not case.report:
            continue

        conf_utc = ensure_utc(sess.conference_schedule)
        hours_until = (conf_utc - now_utc).total_seconds() / 3600.0
        if hours_until <= 0 or hours_until > 72:
            continue

        countdown_label, _ = compute_countdown(sess.conference_schedule)
        venue = sess.venue or DEFAULT_VENUE
        sched_str = format_schedule_display(sess.conference_schedule)
        token = case.report.anonymous_token
        counselor_user_id = sess.counselor_id or case.assigned_counselor_id

        if hours_until <= 6:
            target_event = "REMINDER_HOURS"
            title = (
                f"Conference Starting Soon ({countdown_label}) — {token}"
                if recipient_role == "COUNSELOR"
                else f"Conference Starting Soon ({countdown_label})"
            )
            msg = (
                f"Imminent conference reminder ({countdown_label}): Session for case {token} "
                f"at {venue} on {sched_str}."
            )
        else:
            target_event = "REMINDER_DAYS" if hours_until >= 24 else "REMINDER_HOURS"
            title = (
                f"Upcoming Conference ({countdown_label}) — {token}"
                if recipient_role == "COUNSELOR"
                else f"Upcoming Conference ({countdown_label})"
            )
            msg = (
                f"Upcoming conference reminder ({countdown_label}): Session for case {token} "
                f"at {venue} on {sched_str}."
            )

        exists = db.query(ConferenceNotification).filter(
            ConferenceNotification.mediation_id == sess.mediation_id,
            ConferenceNotification.recipient_role == recipient_role,
            ConferenceNotification.event_type == target_event,
        ).first()
        if not exists:
            notif = ConferenceNotification(
                recipient_role=recipient_role,
                user_id=counselor_user_id if recipient_role == "COUNSELOR" else None,
                case_id=case.case_id,
                report_id=case.report.report_id,
                anonymous_token=token,
                mediation_id=sess.mediation_id,
                event_type=target_event,
                title=title,
                message=msg,
                conference_schedule=sess.conference_schedule,
                venue=venue,
                lead_time_label=countdown_label,
                is_read=False,
            )
            db.add(notif)
            added += 1

    if added > 0:
        db.commit()
    return added
