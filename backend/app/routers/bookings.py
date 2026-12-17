"""
Guidance Counselor Conference Booking Calendar, Vacant Slot Checker,
Reschedule/Cancel, and Dual Notification/Reminder Router.
"""
from datetime import datetime, date, timedelta, timezone
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Body, status
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.database.models import (
    Case, IncidentReport, MediationSession, ConferenceNotification, User, AITriage
)
from app.schemas.pydantic_models import (
    BookingCreateRequest, BookingRescheduleRequest,
    BookingCancelRequest, BookingReminderRequest
)
from app.routers.auth import get_current_user
from app.services.audit_service import log_audit_event
from app.services.notification_service import (
    DEFAULT_VENUE, DEFAULT_REMINDER_LEAD_HOURS,
    compute_countdown, to_naive_utc, ensure_utc,
    create_conference_notifications, ensure_upcoming_auto_reminders,
    serialize_notification, format_schedule_display
)

router = APIRouter(prefix="/bookings", tags=["Guidance Counselor Booking & Reminders"])

VENUES = [
    "UC Main Guidance Office - Room 204",
    "CPC Conference Room",
    "OSA Mediation Room",
]

DAILY_SLOT_HOURS = [8, 9, 10, 11, 13, 14, 15, 16]


def _assert_staff_access(current_user: User) -> None:
    if current_user.role == "Student":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access forbidden: Guidance Counselor or Administrator role required."
        )


def _is_scoped_counselor(current_user: User) -> bool:
    return current_user.role == "Counselor" and current_user.department in ("K12_BasicEd", "College_OSA")


def _assert_case_jurisdiction(case: Case, current_user: User) -> None:
    if _is_scoped_counselor(current_user):
        if case.report and case.report.educational_level != current_user.department:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Case belongs to {case.report.educational_level}, outside your {current_user.department} jurisdiction."
            )


def _serialize_booking(session: MediationSession) -> Dict[str, Any]:
    case = session.case_parent
    rep = case.report if case else None
    counselor = session.counselor
    counselor_name = (
        f"{counselor.first_name} {counselor.last_name}"
        if counselor else None
    )
    countdown_label, urgency = compute_countdown(session.conference_schedule)
    if (session.status or "").upper() == "CANCELLED":
        countdown_label = "Cancelled"
        urgency = "PAST"

    return {
        "mediation_id": session.mediation_id,
        "case_id": session.case_id,
        "report_id": rep.report_id if rep else 0,
        "anonymous_token": rep.anonymous_token if rep else f"CASE-{session.case_id}",
        "case_title": (rep.title or f"Incident Report {rep.anonymous_token}") if rep else f"Case #{session.case_id}",
        "bullying_type": rep.bullying_type if rep else "General",
        "educational_level": rep.educational_level if rep else "K12_BasicEd",
        "counselor_id": session.counselor_id,
        "counselor_name": counselor_name,
        "conference_schedule": session.conference_schedule.isoformat() if session.conference_schedule else None,
        "venue": session.venue or DEFAULT_VENUE,
        "status": session.status or "SCHEDULED",
        "session_outcome": session.session_outcome or "PENDING",
        "reminder_lead_hours": session.reminder_lead_hours or DEFAULT_REMINDER_LEAD_HOURS,
        "countdown_label": countdown_label,
        "urgency": urgency,
        "facilitator_notes": session.facilitator_notes,
        "cancellation_reason": session.cancellation_reason,
    }


def _check_slot_conflict(
    db: Session,
    target_dt: datetime,
    counselor_id: int,
    venue: str,
    exclude_mediation_id: Optional[int] = None,
) -> None:
    """
    Ensures neither the counselor nor the room/venue is double-booked within 55 minutes
    of another active SCHEDULED conference. Raises HTTP 409 Conflict if occupied.
    """
    target_utc = ensure_utc(target_dt)
    clean_venue = (venue or DEFAULT_VENUE).strip().lower()

    active_sessions = db.query(MediationSession).filter(
        MediationSession.status == "SCHEDULED",
        MediationSession.conference_schedule.isnot(None),
    ).all()

    for existing in active_sessions:
        if exclude_mediation_id is not None and existing.mediation_id == exclude_mediation_id:
            continue
        existing_utc = ensure_utc(existing.conference_schedule)
        diff_seconds = abs((existing_utc - target_utc).total_seconds())
        if diff_seconds < 55 * 60:
            same_counselor = existing.counselor_id == counselor_id
            existing_venue = (existing.venue or DEFAULT_VENUE).strip().lower()
            same_venue = existing_venue == clean_venue
            if same_counselor or same_venue:
                conflict_token = (
                    existing.case_parent.report.anonymous_token
                    if (existing.case_parent and existing.case_parent.report)
                    else f"Case #{existing.case_id}"
                )
                conflict_time = format_schedule_display(existing.conference_schedule)
                conflict_reason = (
                    f"venue '{existing.venue or DEFAULT_VENUE}'"
                    if same_venue else "assigned counselor"
                )
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=(
                        f"Time-slot conflict: {conflict_reason} is already booked for {conflict_token} "
                        f"at {conflict_time}. Please choose a vacant slot or another room."
                    )
                )


def _format_hour_label(hour_24: int) -> str:
    if hour_24 == 0:
        return "12:00 AM"
    if hour_24 < 12:
        return f"{hour_24:02d}:00 AM"
    if hour_24 == 12:
        return "12:00 PM"
    return f"{hour_24 - 12:02d}:00 PM"


@router.get("/calendar")
def get_booking_calendar(
    year: Optional[int] = Query(None, ge=2020, le=2100),
    month: Optional[int] = Query(None, ge=1, le=12),
    selected_date_str: Optional[str] = Query(None, alias="date"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Returns monthly booked date counts, daily vacant/occupied time slots (08:00-16:00),
    upcoming scheduled conferences with live countdowns, venues, and bookable cases.
    Strictly enforces Counselor department isolation (K12_BasicEd vs College_OSA).
    """
    _assert_staff_access(current_user)

    today_utc = datetime.now(timezone.utc).date()
    if selected_date_str:
        try:
            target_date = date.fromisoformat(selected_date_str.strip()[:10])
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD.")
    else:
        target_date = today_utc

    cal_year = year or target_date.year
    cal_month = month or target_date.month

    # Query scheduled sessions within jurisdiction
    sess_query = (
        db.query(MediationSession)
        .join(Case, MediationSession.case_id == Case.case_id)
        .join(IncidentReport, Case.report_id == IncidentReport.report_id)
        .filter(
            MediationSession.status == "SCHEDULED",
            MediationSession.conference_schedule.isnot(None),
        )
    )
    if _is_scoped_counselor(current_user):
        sess_query = sess_query.filter(IncidentReport.educational_level == current_user.department)

    scheduled_sessions = sess_query.order_by(MediationSession.conference_schedule.asc()).all()

    # Booked date counts for the requested month
    booked_dates: Dict[str, int] = {}
    day_sessions: List[MediationSession] = []
    upcoming_bookings: List[Dict[str, Any]] = []
    now_cutoff = datetime.now(timezone.utc) - timedelta(minutes=30)

    for sess in scheduled_sessions:
        dt = sess.conference_schedule
        if dt is None:
            continue
        if dt.year == cal_year and dt.month == cal_month:
            key = dt.strftime("%Y-%m-%d")
            booked_dates[key] = booked_dates.get(key, 0) + 1
        if dt.date() == target_date:
            day_sessions.append(sess)
        if ensure_utc(dt) >= now_cutoff:
            upcoming_bookings.append(_serialize_booking(sess))

    # Build daily time-slot availability grid
    slots: List[Dict[str, Any]] = []
    for hr in DAILY_SLOT_HOURS:
        slot_dt = datetime(target_date.year, target_date.month, target_date.day, hr, 0, 0)
        matched_session = None
        for ds in day_sessions:
            if ds.conference_schedule is None:
                continue
            diff_min = abs((ds.conference_schedule - slot_dt).total_seconds()) / 60.0
            if diff_min < 55:
                matched_session = ds
                break

        slots.append({
            "time_24": f"{hr:02d}:00",
            "label": _format_hour_label(hr),
            "iso_datetime": slot_dt.strftime("%Y-%m-%dT%H:%M:%S"),
            "is_vacant": matched_session is None,
            "booking": _serialize_booking(matched_session) if matched_session else None,
        })

    # Available (non-quarantined, non-dismissed) cases in counselor's jurisdiction
    case_query = (
        db.query(Case)
        .join(IncidentReport, Case.report_id == IncidentReport.report_id)
        .outerjoin(AITriage, AITriage.report_id == IncidentReport.report_id)
        .filter(~Case.case_status.in_(["QUARANTINED", "DISMISSED", "DISMISSED_UNSUBSTANTIATED"]))
    )
    if _is_scoped_counselor(current_user):
        case_query = case_query.filter(IncidentReport.educational_level == current_user.department)

    scheduled_case_ids = {s.case_id for s in scheduled_sessions}
    cases = case_query.order_by(IncidentReport.created_at.desc()).all()
    available_cases = []
    for c in cases:
        rep = c.report
        triage = rep.ai_triage if rep else None
        c_name = (
            f"{c.assigned_counselor.first_name} {c.assigned_counselor.last_name}"
            if c.assigned_counselor else None
        )
        available_cases.append({
            "case_id": c.case_id,
            "report_id": rep.report_id,
            "anonymous_token": rep.anonymous_token,
            "title": rep.title or f"Incident Report {rep.anonymous_token}",
            "bullying_type": rep.bullying_type,
            "educational_level": rep.educational_level,
            "case_status": c.case_status,
            "severity_level": triage.severity_level if triage else "Moderate",
            "assigned_counselor_name": c_name,
            "has_active_booking": c.case_id in scheduled_case_ids,
        })

    return {
        "selected_date": target_date.isoformat(),
        "month": cal_month,
        "year": cal_year,
        "venues": VENUES,
        "booked_dates": booked_dates,
        "slots": slots,
        "upcoming_bookings": upcoming_bookings,
        "available_cases": available_cases,
    }


@router.get("/notifications")
def get_counselor_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Returns conference notifications & live Days/Hours reminders for the logged-in
    Counselor (filtered to their jurisdiction/user_id) or Admin.
    """
    _assert_staff_access(current_user)

    # First ensure dynamic reminders exist for imminent scheduled conferences in jurisdiction
    sess_query = (
        db.query(MediationSession)
        .join(Case, MediationSession.case_id == Case.case_id)
        .join(IncidentReport, Case.report_id == IncidentReport.report_id)
        .filter(
            MediationSession.status == "SCHEDULED",
            MediationSession.conference_schedule.isnot(None),
        )
    )
    if _is_scoped_counselor(current_user):
        sess_query = sess_query.filter(IncidentReport.educational_level == current_user.department)
    active_sessions = sess_query.all()
    ensure_upcoming_auto_reminders(db, active_sessions, recipient_role="COUNSELOR")

    # Fetch counselor notifications scoped to jurisdiction
    notif_query = (
        db.query(ConferenceNotification)
        .join(IncidentReport, ConferenceNotification.report_id == IncidentReport.report_id)
        .filter(ConferenceNotification.recipient_role == "COUNSELOR")
    )
    if _is_scoped_counselor(current_user):
        notif_query = notif_query.filter(
            (IncidentReport.educational_level == current_user.department)
            | (ConferenceNotification.user_id == current_user.user_id)
        )

    notifs = notif_query.order_by(ConferenceNotification.created_at.desc()).limit(50).all()
    unread_count = sum(1 for n in notifs if not n.is_read)

    return {
        "unread_count": unread_count,
        "notifications": [serialize_notification(n) for n in notifs],
    }


@router.put("/notifications/read-all")
def mark_all_notifications_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _assert_staff_access(current_user)

    notif_query = (
        db.query(ConferenceNotification)
        .join(IncidentReport, ConferenceNotification.report_id == IncidentReport.report_id)
        .filter(
            ConferenceNotification.recipient_role == "COUNSELOR",
            ConferenceNotification.is_read == False,
        )
    )
    if _is_scoped_counselor(current_user):
        notif_query = notif_query.filter(
            (IncidentReport.educational_level == current_user.department)
            | (ConferenceNotification.user_id == current_user.user_id)
        )

    items = notif_query.all()
    for n in items:
        n.is_read = True
    db.commit()

    return {"message": "All notifications marked as read.", "updated_count": len(items)}


@router.put("/notifications/{notification_id}/read")
def mark_notification_read(
    notification_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _assert_staff_access(current_user)
    notif = db.query(ConferenceNotification).filter(
        ConferenceNotification.notification_id == notification_id
    ).first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found.")

    notif.is_read = True
    db.commit()
    return {"message": "Notification marked as read.", "notification_id": notification_id, "is_read": True}


@router.post("")
def create_conference_booking(
    payload: BookingCreateRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Books a vacant conference slot for a case.
    Prevents double-booking of the same counselor or room within 55 minutes (HTTP 409).
    Notifies BOTH Student and Guidance Counselor with Days/Hours lead-time reminders.
    """
    _assert_staff_access(current_user)

    case = db.query(Case).filter(Case.case_id == payload.case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case file not found.")
    _assert_case_jurisdiction(case, current_user)

    sched_dt = to_naive_utc(payload.conference_schedule)
    venue = (payload.venue or DEFAULT_VENUE).strip() or DEFAULT_VENUE
    reminder_lead = (payload.reminder_lead_hours or DEFAULT_REMINDER_LEAD_HOURS).strip()

    # Reuse existing open/non-completed mediation session if any, else create a new one
    existing_open = (
        db.query(MediationSession)
        .filter(
            MediationSession.case_id == case.case_id,
            MediationSession.status != "COMPLETED",
        )
        .order_by(MediationSession.created_at.desc())
        .first()
    )

    _check_slot_conflict(
        db=db,
        target_dt=sched_dt,
        counselor_id=current_user.user_id,
        venue=venue,
        exclude_mediation_id=existing_open.mediation_id if existing_open else None,
    )

    if existing_open:
        session = existing_open
        session.counselor_id = current_user.user_id
        session.conference_schedule = sched_dt
        session.venue = venue
        session.reminder_lead_hours = reminder_lead
        session.status = "SCHEDULED"
        session.cancellation_reason = None
        if payload.notes and payload.notes.strip():
            session.facilitator_notes = payload.notes.strip()
    else:
        # Preserve pre_conference_done if case already completed an earlier session
        prior = (
            db.query(MediationSession)
            .filter(MediationSession.case_id == case.case_id)
            .order_by(MediationSession.created_at.desc())
            .first()
        )
        session = MediationSession(
            case_id=case.case_id,
            counselor_id=current_user.user_id,
            pre_conference_done=prior.pre_conference_done if prior else False,
            victim_readiness=prior.victim_readiness if prior else 3,
            offender_accountability=prior.offender_accountability if prior else 3,
            power_imbalance_safe=prior.power_imbalance_safe if prior else True,
            voluntary_consent=prior.voluntary_consent if prior else True,
            pre_conference_notes=prior.pre_conference_notes if prior else None,
            conference_schedule=sched_dt,
            venue=venue,
            reminder_lead_hours=reminder_lead,
            session_outcome="PENDING",
            facilitator_notes=payload.notes.strip() if (payload.notes and payload.notes.strip()) else None,
            status="SCHEDULED",
        )
        db.add(session)

    if case.case_status not in ("AGREEMENT_MONITORING", "RESOLVED", "CLOSED"):
        case.case_status = "MEDIATION"
        case.report.status = "MEDIATION"

    db.flush()

    actor_name = f"{current_user.first_name} {current_user.last_name}"
    create_conference_notifications(
        db=db,
        case=case,
        session=session,
        event_type="SCHEDULED",
        actor_name=actor_name,
    )

    db.commit()
    db.refresh(session)

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="BOOK_CONFERENCE",
        module="BOOKINGS",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Booked conference for Case #{case.case_id} ({case.report.anonymous_token}) at {venue} on {format_schedule_display(sched_dt)}",
    )

    return {
        "message": "Conference booked successfully. Notifications & reminders sent to Student and Counselor.",
        "booking": _serialize_booking(session),
    }


@router.put("/{mediation_id}/reschedule")
def reschedule_conference_booking(
    mediation_id: int,
    payload: BookingRescheduleRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Reschedules an existing conference to a new vacant date/time and/or venue.
    """
    _assert_staff_access(current_user)

    session = db.query(MediationSession).filter(MediationSession.mediation_id == mediation_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Conference booking not found.")

    case = session.case_parent
    _assert_case_jurisdiction(case, current_user)

    new_dt = to_naive_utc(payload.conference_schedule)
    new_venue = (payload.venue.strip() if (payload.venue and payload.venue.strip()) else (session.venue or DEFAULT_VENUE))

    _check_slot_conflict(
        db=db,
        target_dt=new_dt,
        counselor_id=session.counselor_id or current_user.user_id,
        venue=new_venue,
        exclude_mediation_id=session.mediation_id,
    )

    session.conference_schedule = new_dt
    session.venue = new_venue
    if payload.reminder_lead_hours and payload.reminder_lead_hours.strip():
        session.reminder_lead_hours = payload.reminder_lead_hours.strip()
    session.status = "SCHEDULED"
    session.cancellation_reason = None

    actor_name = f"{current_user.first_name} {current_user.last_name}"
    create_conference_notifications(
        db=db,
        case=case,
        session=session,
        event_type="RESCHEDULED",
        actor_name=actor_name,
        reason=payload.reason,
    )

    db.commit()
    db.refresh(session)

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="RESCHEDULE_CONFERENCE",
        module="BOOKINGS",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Rescheduled conference #{mediation_id} ({case.report.anonymous_token}) to {format_schedule_display(new_dt)} at {new_venue}",
    )

    return {
        "message": "Conference rescheduled successfully. Updated reminders dispatched to Student and Counselor.",
        "booking": _serialize_booking(session),
    }


@router.post("/{mediation_id}/cancel")
def cancel_conference_booking(
    mediation_id: int,
    request: Request,
    payload: Optional[BookingCancelRequest] = Body(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Cancels a scheduled conference, frees the slot back to Vacant,
    and notifies both Student and Counselor.
    """
    _assert_staff_access(current_user)

    session = db.query(MediationSession).filter(MediationSession.mediation_id == mediation_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Conference booking not found.")

    case = session.case_parent
    _assert_case_jurisdiction(case, current_user)

    reason_text = (payload.reason.strip() if (payload and payload.reason and payload.reason.strip()) else "Cancelled by Guidance Office")
    session.status = "CANCELLED"
    session.cancellation_reason = reason_text

    actor_name = f"{current_user.first_name} {current_user.last_name}"
    create_conference_notifications(
        db=db,
        case=case,
        session=session,
        event_type="CANCELLED",
        actor_name=actor_name,
        reason=reason_text,
    )

    db.commit()
    db.refresh(session)

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="CANCEL_CONFERENCE",
        module="BOOKINGS",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Cancelled conference #{mediation_id} ({case.report.anonymous_token}). Reason: {reason_text}",
    )

    return {
        "message": "Conference cancelled. Time slot is now vacant and both parties have been notified.",
        "booking": _serialize_booking(session),
    }


@router.post("/{mediation_id}/send-reminder")
def send_conference_reminder_now(
    mediation_id: int,
    request: Request,
    payload: Optional[BookingReminderRequest] = Body(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Immediately dispatches a Days/Hours reminder notification to BOTH Student and Counselor.
    """
    _assert_staff_access(current_user)

    session = db.query(MediationSession).filter(MediationSession.mediation_id == mediation_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Conference booking not found.")

    case = session.case_parent
    _assert_case_jurisdiction(case, current_user)

    countdown_label, urgency = compute_countdown(session.conference_schedule)
    lead_label = (
        payload.lead_time_label.strip()
        if (payload and payload.lead_time_label and payload.lead_time_label.strip())
        else countdown_label
    )
    event_type = "REMINDER_HOURS" if (urgency == "HOURS" or "hour" in lead_label.lower() or "min" in lead_label.lower()) else "REMINDER_DAYS"

    actor_name = f"{current_user.first_name} {current_user.last_name}"
    create_conference_notifications(
        db=db,
        case=case,
        session=session,
        event_type=event_type,
        actor_name=actor_name,
        lead_time_label=lead_label,
    )

    db.commit()

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="SEND_CONFERENCE_REMINDER",
        module="BOOKINGS",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Dispatched {event_type} ({lead_label}) for conference #{mediation_id} ({case.report.anonymous_token})",
    )

    return {
        "message": f"Reminder ({lead_label}) sent to Student and Counselor.",
        "event_type": event_type,
        "lead_time_label": lead_label,
        "booking": _serialize_booking(session),
    }
