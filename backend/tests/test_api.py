import io
import pytest
from fastapi.testclient import TestClient
from PIL import Image
from app.main import app
from app.services.exif_stripper import strip_exif_metadata
from app.services.ai_triage import analyze_incident_report

client = TestClient(app)

def test_health_and_root():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"

    res_root = client.get("/")
    assert res_root.status_code == 200
    assert "BraveSpace AI" in res_root.json()["system"]

def test_exif_metadata_stripping():
    # Create test in-memory image
    test_img = Image.new("RGB", (100, 100), color=(255, 0, 0))
    img_byte_arr = io.BytesIO()
    test_img.save(img_byte_arr, format='JPEG')
    raw_bytes = img_byte_arr.getvalue()

    filename, filepath, summary = strip_exif_metadata(raw_bytes, "test_camera_photo.jpg")
    assert filename.startswith("evidence_")
    assert summary["exif_stripped"] is True
    assert summary["gps_removed"] is True

def test_ai_triage_engine(monkeypatch):
    monkeypatch.setattr("app.services.ai_triage.settings.GEMINI_API_KEY", "")
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    # Critical test
    crit_result = analyze_incident_report(
        description="Senior students threatened to beat me up and stab me with a knife after school.",
        bullying_type="Physical",
        location="Hallway",
        frequency="Ongoing",
        educational_level="K12_BasicEd"
    )
    assert crit_result["severity_level"] in ["Critical", "High"]
    assert "Physical Bullying" in crit_result["categorization"]
    assert crit_result["threat_score"] > 60
    assert "credibility_score" in crit_result
    assert crit_result["credibility_score"] >= 75
    assert crit_result["authenticity_assessment"] in ["High Reliability", "Plausible / Corroborated"]

    # Fake / Troll report test
    fake_result = analyze_incident_report(
        description="lololol asdf prank test fake report haha",
        bullying_type="Verbal",
        location="Hallway",
        frequency="Once",
        educational_level="K12_BasicEd"
    )
    assert fake_result["credibility_score"] < 50
    assert fake_result["authenticity_assessment"] == "Suspected False / Malicious"

    # Cyber test
    cyber_result = analyze_incident_report(
        description="Spreading rumors and doctored pictures on Facebook Messenger group chat.",
        bullying_type="Cyber",
        location="Online",
        frequency="A few times",
        educational_level="K12_BasicEd"
    )
    assert "Cyberbullying" in cyber_result["categorization"]

def test_anonymous_report_submission_and_token_lookup(monkeypatch):
    from app.database.connection import SessionLocal
    from app.database.models import User, IncidentReport

    monkeypatch.setattr("app.services.ai_triage.settings.GEMINI_API_KEY", "")
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)

    # 1. Unauthenticated report submission must be rejected (401)
    payload = {
        "school_id": 1,
        "title": "Incident at Library stairs",
        "description": "Two classmates are calling me names and threatening to hide my backpack every morning.",
        "bullying_type": "Verbal",
        "location": "Classroom",
        "frequency": "Ongoing",
        "educational_level": "K12_BasicEd"
    }
    unauth_res = client.post("/api/v1/reports", json=payload)
    assert unauth_res.status_code == 401

    # 2. Non-UC-Main Campus student (UC Banilad) must be blocked (403)
    banilad_res = client.post("/api/v1/auth/student-login", json={
        "student_id_number": "24909999",
        "password": "StudentPass123!"
    })
    assert banilad_res.status_code == 403

    # Clear any prior test reports for student 23804800 using ORM cascade so no orphan rows remain
    db = SessionLocal()
    student = db.query(User).filter(User.student_id_number == "23804800").first()
    if student:
        for rep in db.query(IncidentReport).filter(IncidentReport.student_user_id == student.user_id).all():
            db.delete(rep)
        db.commit()
    db.close()

    # 3. Verified UC Main Campus student login
    login_res = client.post("/api/v1/auth/student-login", json={
        "student_id_number": "23804800",
        "password": "StudentPass123!"
    })
    assert login_res.status_code == 200
    login_data = login_res.json()
    assert login_data["user"]["student_id_number"] == "23804800"
    assert login_data["weekly_quota"]["weekly_limit"] == 3
    assert login_data["weekly_quota"]["reports_remaining_this_week"] == 3
    student_headers = {"Authorization": f"Bearer {login_data['access_token']}"}

    # Student JWT must NOT be allowed to access counselor /cases endpoint
    forbidden_cases = client.get("/api/v1/cases", headers=student_headers)
    assert forbidden_cases.status_code == 403

    # 4. Submit 1st report (succeeds, 2 remaining)
    res = client.post("/api/v1/reports", json=payload, headers=student_headers)
    assert res.status_code == 200
    data = res.json()
    assert "anonymous_token" in data
    assert data["anonymous_token"].startswith("BSA-")
    assert data["reports_remaining_this_week"] == 2
    token = data["anonymous_token"]

    # 5. Submit 2nd and 3rd reports (succeed), then 4th report must be blocked with 429
    res2 = client.post("/api/v1/reports", json=payload, headers=student_headers)
    assert res2.status_code == 200
    assert res2.json()["reports_remaining_this_week"] == 1

    res3 = client.post("/api/v1/reports", json=payload, headers=student_headers)
    assert res3.status_code == 200
    assert res3.json()["reports_remaining_this_week"] == 0

    res4 = client.post("/api/v1/reports", json=payload, headers=student_headers)
    assert res4.status_code == 429

    # Lookup by token
    res_status = client.get(f"/api/v1/reports/status/{token}")
    assert res_status.status_code == 200
    status_data = res_status.json()
    assert status_data["anonymous_token"] == token
    assert len(status_data["timeline"]) == 5
    assert len(status_data["support_hotlines"]) > 0

    # Send anonymous message
    msg_payload = {"sender_type": "STUDENT", "message_text": "Here is an additional note: they were wearing red jackets."}
    res_msg = client.post(f"/api/v1/reports/status/{token}/messages", json=msg_payload)
    assert res_msg.status_code == 200
    assert res_msg.json()["sender_type"] == "STUDENT"

    # Clean up test reports for 23804800 using ORM cascade so demo account stays fresh with 3/3 quota
    db = SessionLocal()
    student = db.query(User).filter(User.student_id_number == "23804800").first()
    if student:
        for rep in db.query(IncidentReport).filter(IncidentReport.student_user_id == student.user_id).all():
            db.delete(rep)
        db.commit()
    db.close()

def test_counselor_auth_and_case_management():
    # Login as K12 counselor
    login_res = client.post("/api/v1/auth/login", json={
        "email": "counselor.k12@bravespace.edu",
        "password": "CounselorPass123!"
    })
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Get cases
    cases_res = client.get("/api/v1/cases", headers=headers)
    assert cases_res.status_code == 200
    cases_list = cases_res.json()
    assert len(cases_list) > 0

    first_case_id = cases_list[0]["case_id"]

    # Get case details
    detail_res = client.get(f"/api/v1/cases/{first_case_id}", headers=headers)
    assert detail_res.status_code == 200
    assert detail_res.json()["case_id"] == first_case_id

    # Test Pre-Conference submission
    pre_res = client.post(
        f"/api/v1/restorative/cases/{first_case_id}/pre-conference",
        headers=headers,
        json={
            "victim_readiness": 4,
            "offender_accountability": 4,
            "power_imbalance_safe": True,
            "voluntary_consent": True,
            "pre_conference_notes": "Both parties screened and ready for mediated dialogue."
        }
    )
    assert pre_res.status_code == 200

    # Test Dismiss Case as False / Unsubstantiated
    dismiss_res = client.post(
        f"/api/v1/cases/{first_case_id}/dismiss",
        headers=headers,
        json={
            "dismissal_reason": "Prank / Unsubstantiated Report",
            "dismissal_notes": "Identified as meme submission with no corroborating evidence."
        }
    )
    assert dismiss_res.status_code == 200
    assert dismiss_res.json()["case_status"] == "DISMISSED"

def test_admin_and_compliance():
    # Login as Admin
    admin_res = client.post("/api/v1/auth/login", json={
        "email": "admin@bravespace.edu",
        "password": "AdminPass123!"
    })
    assert admin_res.status_code == 200
    token = admin_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Analytics
    analytics_res = client.get("/api/v1/compliance/analytics", headers=headers)
    assert analytics_res.status_code == 200
    assert analytics_res.json()["total_reports"] >= 4

    # Staff list
    staff_res = client.get("/api/v1/admin/staff", headers=headers)
    assert staff_res.status_code == 200
    assert len(staff_res.json()) >= 3

    # Audit logs
    audit_res = client.get("/api/v1/admin/audit-logs", headers=headers)
    assert audit_res.status_code == 200
    assert len(audit_res.json()) > 0


def test_lms_student_roster_and_first_time_activation():
    from app.database.connection import SessionLocal
    from app.database.models import User

    # 1. Admin logs in and adds a new UC Main student (Name, Age, Year & Course — no password set)
    admin_res = client.post("/api/v1/auth/login", json={
        "email": "admin@bravespace.edu",
        "password": "AdminPass123!"
    })
    assert admin_res.status_code == 200
    admin_headers = {"Authorization": f"Bearer {admin_res.json()['access_token']}"}

    test_sid = "23991234"
    # Clean up if left from a previous test run
    db = SessionLocal()
    old = db.query(User).filter(User.student_id_number.in_([test_sid, "23991235"])).all()
    for o in old:
        db.delete(o)
    db.commit()
    db.close()

    add_res = client.post("/api/v1/admin/students", headers=admin_headers, json={
        "student_id_number": test_sid,
        "first_name": "Alex",
        "last_name": "Rivera",
        "age": 20,
        "grade_section": "BSIT 4th Year - Section A",
        "department": "College_OSA",
        "campus_code": "UC-MAIN"
    })
    assert add_res.status_code == 200
    added = add_res.json()
    assert added["student_id_number"] == test_sid
    assert added["age"] == 20
    assert added["must_set_password"] is True

    # 2. Bulk CSV import
    csv_res = client.post("/api/v1/admin/students/import-csv", headers=admin_headers, json={
        "csv_text": "student_id_number,first_name,last_name,age,year_course,department,campus_code\n23991235,Nina,Lopez,19,BSCS 2nd Year,College_OSA,UC-MAIN"
    })
    assert csv_res.status_code == 200
    assert csv_res.json()["imported_count"] == 1

    # 3. Student lookup pulls pre-loaded Registrar info and detects First-Time Login
    lookup_res = client.post("/api/v1/auth/student-lookup", json={"student_id_number": test_sid})
    assert lookup_res.status_code == 200
    profile = lookup_res.json()
    assert profile["first_name"] == "Alex"
    assert profile["age"] == 20
    assert profile["grade_section"] == "BSIT 4th Year - Section A"
    assert profile["must_set_password"] is True

    # 4. Student activates by setting their own password on first login
    act_res = client.post("/api/v1/auth/student-activate", json={
        "student_id_number": test_sid,
        "new_password": "MyNewSecurePass2026!"
    })
    assert act_res.status_code == 200
    assert act_res.json()["user"]["must_set_password"] is False
    assert act_res.json()["weekly_quota"]["reports_remaining_this_week"] == 3

    # 5. Subsequent lookup shows activated, and login works with the new password
    lookup2 = client.post("/api/v1/auth/student-lookup", json={"student_id_number": test_sid})
    assert lookup2.status_code == 200
    assert lookup2.json()["must_set_password"] is False

    login2 = client.post("/api/v1/auth/student-login", json={
        "student_id_number": test_sid,
        "password": "MyNewSecurePass2026!"
    })
    assert login2.status_code == 200

    # Clean up test students
    db = SessionLocal()
    for o in db.query(User).filter(User.student_id_number.in_([test_sid, "23991235"])).all():
        db.delete(o)
    db.commit()
    db.close()


def test_booking_calendar_conflict_reschedule_cancel_and_notifications():
    from datetime import datetime, timedelta, timezone
    from app.database.connection import SessionLocal
    from app.database.models import IncidentReport, MediationSession, ConferenceNotification
    from app.services.notification_service import to_naive_utc

    # Login as K12 Counselor and OSA Counselor
    k12_login = client.post("/api/v1/auth/login", json={
        "email": "counselor.k12@bravespace.edu",
        "password": "CounselorPass123!"
    })
    assert k12_login.status_code == 200
    k12_headers = {"Authorization": f"Bearer {k12_login.json()['access_token']}"}

    osa_login = client.post("/api/v1/auth/login", json={
        "email": "counselor.osa@bravespace.edu",
        "password": "CounselorPass123!"
    })
    assert osa_login.status_code == 200
    osa_headers = {"Authorization": f"Bearer {osa_login.json()['access_token']}"}

    # Ensure Case 1 & Case 2 are active/non-dismissed in DB for testing
    db = SessionLocal()
    rep1 = db.query(IncidentReport).filter(IncidentReport.anonymous_token == "BSA-2026-X8K92").first()
    rep2 = db.query(IncidentReport).filter(IncidentReport.anonymous_token == "BSA-2026-R4M17").first()
    assert rep1 is not None and rep2 is not None
    case1_id = rep1.case_file.case_id
    case2_id = rep2.case_file.case_id
    if rep1.case_file.case_status == "DISMISSED":
        rep1.case_file.case_status = "AGREEMENT_MONITORING"
    if rep2.case_file.case_status == "DISMISSED":
        rep2.case_file.case_status = "PRE_CONFERENCE"
    db.commit()
    db.close()

    target_date = (datetime.now(timezone.utc) + timedelta(days=5)).date()
    target_date_str = target_date.isoformat()

    # 1. Fetch booking calendar & verify vacant slots + department isolation
    cal_res = client.get(
        f"/api/v1/bookings/calendar?year={target_date.year}&month={target_date.month}&date={target_date_str}",
        headers=k12_headers,
    )
    assert cal_res.status_code == 200
    cal = cal_res.json()
    assert len(cal["slots"]) == 8
    assert len(cal["venues"]) >= 3
    assert all(c["educational_level"] == "K12_BasicEd" for c in cal["available_cases"])
    slot_14 = next(s for s in cal["slots"] if s["time_24"] == "14:00")
    assert slot_14["is_vacant"] is True

    osa_cal = client.get("/api/v1/bookings/calendar", headers=osa_headers)
    assert osa_cal.status_code == 200
    assert all(c["educational_level"] == "College_OSA" for c in osa_cal.json()["available_cases"])

    # 2. Book vacant 14:00 slot for Case 2
    book_res = client.post("/api/v1/bookings", headers=k12_headers, json={
        "case_id": case2_id,
        "conference_schedule": f"{target_date_str}T14:00:00",
        "venue": "UC Main Guidance Office - Room 204",
        "reminder_lead_hours": "24,2",
        "notes": "Restorative pre-conference intake booking test."
    })
    assert book_res.status_code == 200
    booking = book_res.json()["booking"]
    mediation_id = booking["mediation_id"]
    assert booking["status"] == "SCHEDULED"
    assert booking["venue"] == "UC Main Guidance Office - Room 204"
    assert booking["countdown_label"]

    # Verify slot is now occupied
    cal_after = client.get(
        f"/api/v1/bookings/calendar?year={target_date.year}&month={target_date.month}&date={target_date_str}",
        headers=k12_headers,
    ).json()
    slot_14_after = next(s for s in cal_after["slots"] if s["time_24"] == "14:00")
    assert slot_14_after["is_vacant"] is False
    assert slot_14_after["booking"]["anonymous_token"] == "BSA-2026-R4M17"

    # 3. Double-booking conflict guard -> HTTP 409 Conflict
    conflict_res = client.post("/api/v1/bookings", headers=k12_headers, json={
        "case_id": case1_id,
        "conference_schedule": f"{target_date_str}T14:15:00",
        "venue": "UC Main Guidance Office - Room 204",
        "reminder_lead_hours": "24,2",
    })
    assert conflict_res.status_code == 409

    # 4. Reschedule to 15:00 in CPC Conference Room
    resched_res = client.put(f"/api/v1/bookings/{mediation_id}/reschedule", headers=k12_headers, json={
        "conference_schedule": f"{target_date_str}T15:00:00",
        "venue": "CPC Conference Room",
        "reminder_lead_hours": "48,24,2",
        "reason": "Moved to a quieter conference room."
    })
    assert resched_res.status_code == 200
    assert resched_res.json()["booking"]["venue"] == "CPC Conference Room"

    cal_resched = client.get(
        f"/api/v1/bookings/calendar?year={target_date.year}&month={target_date.month}&date={target_date_str}",
        headers=k12_headers,
    ).json()
    assert next(s for s in cal_resched["slots"] if s["time_24"] == "14:00")["is_vacant"] is True
    assert next(s for s in cal_resched["slots"] if s["time_24"] == "15:00")["is_vacant"] is False

    # 5. Send immediate reminder + verify Counselor & Student notifications
    rem_res = client.post(
        f"/api/v1/bookings/{mediation_id}/send-reminder",
        headers=k12_headers,
        json={"lead_time_label": "2 hours before"}
    )
    assert rem_res.status_code == 200
    assert rem_res.json()["event_type"] == "REMINDER_HOURS"

    c_notifs = client.get("/api/v1/bookings/notifications", headers=k12_headers)
    assert c_notifs.status_code == 200
    c_data = c_notifs.json()
    assert c_data["unread_count"] > 0
    event_types = {n["event_type"] for n in c_data["notifications"]}
    assert "SCHEDULED" in event_types
    assert "RESCHEDULED" in event_types
    assert "REMINDER_HOURS" in event_types

    first_nid = c_data["notifications"][0]["notification_id"]
    mark_one = client.put(f"/api/v1/bookings/notifications/{first_nid}/read", headers=k12_headers)
    assert mark_one.status_code == 200
    mark_all = client.put("/api/v1/bookings/notifications/read-all", headers=k12_headers)
    assert mark_all.status_code == 200

    # Student public token tracker receives upcoming_conference & notifications
    student_status = client.get("/api/v1/reports/status/BSA-2026-R4M17")
    assert student_status.status_code == 200
    s_data = student_status.json()
    assert s_data["upcoming_conference"] is not None
    assert s_data["upcoming_conference"]["venue"] == "CPC Conference Room"
    assert s_data["upcoming_conference"]["status"] == "SCHEDULED"
    assert len(s_data["notifications"]) > 0

    # 6. Cancel conference & verify slot returns to vacant
    cancel_res = client.post(
        f"/api/v1/bookings/{mediation_id}/cancel",
        headers=k12_headers,
        json={"reason": "Student requested different date."}
    )
    assert cancel_res.status_code == 200
    assert cancel_res.json()["booking"]["status"] == "CANCELLED"
    assert cancel_res.json()["booking"]["cancellation_reason"] == "Student requested different date."

    cal_cancel = client.get(
        f"/api/v1/bookings/calendar?year={target_date.year}&month={target_date.month}&date={target_date_str}",
        headers=k12_headers,
    ).json()
    assert next(s for s in cal_cancel["slots"] if s["time_24"] == "15:00")["is_vacant"] is True

    # Restore Case 2 demo upcoming conference (~3 hours from now)
    db = SessionLocal()
    med = db.query(MediationSession).filter(MediationSession.mediation_id == mediation_id).first()
    if med:
        med.conference_schedule = to_naive_utc(datetime.now(timezone.utc) + timedelta(hours=3))
        med.venue = "UC Main Guidance Office - Room 204"
        med.reminder_lead_hours = "24,2"
        med.status = "SCHEDULED"
        med.cancellation_reason = None
        db.commit()
    db.close()


def test_audio_video_upload_and_http_206_streaming():
    import os
    import wave
    import struct
    from app.database.connection import SessionLocal
    from app.database.models import Evidence

    # 1. Upload valid in-memory WAV audio clip
    wav_buf = io.BytesIO()
    with wave.open(wav_buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(8000)
        wf.writeframes(struct.pack("<h", 0) * 4000)
    wav_bytes = wav_buf.getvalue()

    audio_res = client.post(
        "/api/v1/evidence/upload",
        files={"file": ("voice_threat.wav", wav_bytes, "audio/wav")},
        data={"report_id": "0"},
    )
    assert audio_res.status_code == 200
    a_data = audio_res.json()
    assert a_data["media_kind"] == "audio"
    assert a_data["sanitized_filename"].startswith("sanitized_audio_")
    assert a_data["stream_url"] == f"/api/v1/evidence/stream/{a_data['sanitized_filename']}"
    assert a_data["exif_stripped"] is True

    # 2. Upload MP4 video clip
    fake_mp4_bytes = b"\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00mp42isom" + (b"\xAB" * 8192)
    video_res = client.post(
        "/api/v1/evidence/upload",
        files={"file": ("hallway_clip.mp4", fake_mp4_bytes, "video/mp4")},
        data={"report_id": "0"},
    )
    assert video_res.status_code == 200
    v_data = video_res.json()
    assert v_data["media_kind"] == "video"
    assert v_data["sanitized_filename"].startswith("sanitized_video_")
    assert v_data["stream_url"] == f"/api/v1/evidence/stream/{v_data['sanitized_filename']}"

    # 3. HTTP 206 Partial Content byte-range streaming on video
    stream_v = client.get(v_data["stream_url"], headers={"Range": "bytes=0-1023"})
    assert stream_v.status_code == 206
    assert stream_v.headers.get("accept-ranges") == "bytes"
    assert stream_v.headers.get("content-range") == f"bytes 0-1023/{len(fake_mp4_bytes)}"
    assert len(stream_v.content) == 1024
    assert stream_v.headers.get("content-type", "").startswith("video/mp4")

    # 4. HTTP 206 byte-range streaming on seeded WAV clip
    stream_seed_wav = client.get(
        "/api/v1/evidence/stream/evidence_gate_voicemail.wav",
        headers={"Range": "bytes=0-511"},
    )
    assert stream_seed_wav.status_code == 206
    assert len(stream_seed_wav.content) == 512
    assert stream_seed_wav.headers.get("content-type", "").startswith("audio/wav")

    # 5. Invalid range returns 416; path traversal rejected
    bad_range = client.get(v_data["stream_url"], headers={"Range": "bytes=9999999-99999999"})
    assert bad_range.status_code == 416

    traversal = client.get("/api/v1/evidence/stream/..%2Fbravespace.db")
    assert traversal.status_code in (400, 404)

    # 6. AI triage handles audio/video evidence cleanly without PIL errors (and stays honest when offline)
    triage_av = analyze_incident_report(
        description="A senior threatened me by voicemail near the main gate.",
        bullying_type="Verbal",
        location="Off-Campus Gate",
        frequency="Ongoing",
        educational_level="College_OSA",
        has_image_evidence=True,
        image_paths=[a_data["file_path"], v_data["file_path"]],
    )
    assert triage_av["media_analyzed"]["audio"] == 1
    assert triage_av["media_analyzed"]["video"] == 1
    assert triage_av["routed_department"] == "College_OSA"
    assert len(triage_av["image_analysis"]) > 20

    # Clean up uploaded test files & DB rows
    db = SessionLocal()
    for ev_id in (a_data["evidence_id"], v_data["evidence_id"]):
        ev = db.query(Evidence).filter(Evidence.evidence_id == ev_id).first()
        if ev:
            if ev.file_path and os.path.exists(ev.file_path):
                os.remove(ev.file_path)
            db.delete(ev)
    db.commit()
    db.close()


def test_mediation_no_consensus_escalated_and_compliance_formatting():
    from datetime import datetime, timedelta, timezone
    from app.database.connection import SessionLocal
    from app.database.models import IncidentReport, MediationSession

    login_res = client.post("/api/v1/auth/login", json={
        "email": "counselor.k12@bravespace.edu",
        "password": "CounselorPass123!"
    })
    assert login_res.status_code == 200
    headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

    db = SessionLocal()
    rep4 = db.query(IncidentReport).filter(IncidentReport.anonymous_token == "BSA-2026-P2L88").first()
    assert rep4 is not None and rep4.case_file is not None
    case4_id = rep4.case_file.case_id
    orig_status = rep4.case_file.case_status
    orig_rep_status = rep4.status
    med4 = db.query(MediationSession).filter(MediationSession.case_id == case4_id).order_by(MediationSession.created_at.desc()).first()
    orig_outcome = med4.session_outcome if med4 else "CONSENSUS_REACHED"
    orig_med_status = med4.status if med4 else "COMPLETED"
    db.close()

    future_iso = (datetime.now(timezone.utc) + timedelta(days=3)).replace(hour=11, minute=0, second=0, microsecond=0).isoformat()

    # Save NO_CONSENSUS_ESCALATED with venue & reminders
    med_res = client.post(
        f"/api/v1/restorative/cases/{case4_id}/mediation",
        headers=headers,
        json={
            "conference_schedule": future_iso,
            "session_outcome": "NO_CONSENSUS_ESCALATED",
            "facilitator_notes": "Parties could not reach mutual consensus; referred to Disciplinary Board.",
            "status": "COMPLETED",
            "venue": "CPC Conference Room",
            "reminder_lead_hours": "48,24,2",
        }
    )
    assert med_res.status_code == 200
    assert med_res.json()["session_outcome"] == "NO_CONSENSUS_ESCALATED"
    assert med_res.json()["venue"] == "CPC Conference Room"

    # Compliance preview formats NO_CONSENSUS_ESCALATED clearly
    prev_res = client.get(f"/api/v1/compliance/preview/{case4_id}", headers=headers)
    assert prev_res.status_code == 200
    assert prev_res.json()["session_outcome_label"] == "Mediation Unresolved — Escalated to Disciplinary Board"
    assert prev_res.json()["session_outcome"] == "Mediation Unresolved — Escalated to Disciplinary Board"

    # Legacy FAILED_ESCALATE is also accepted and normalized
    legacy_res = client.post(
        f"/api/v1/restorative/cases/{case4_id}/mediation",
        headers=headers,
        json={
            "conference_schedule": future_iso,
            "session_outcome": "FAILED_ESCALATE",
            "facilitator_notes": "Legacy code normalization check.",
            "status": "COMPLETED",
        }
    )
    assert legacy_res.status_code == 200
    assert legacy_res.json()["session_outcome"] == "NO_CONSENSUS_ESCALATED"

    # Case details exposes venue, reminder_lead_hours, cancellation_reason
    detail_res = client.get(f"/api/v1/cases/{case4_id}", headers=headers)
    assert detail_res.status_code == 200
    assert detail_res.json()["mediation"]["venue"] == "CPC Conference Room"
    assert detail_res.json()["mediation"]["reminder_lead_hours"] == "48,24,2"

    # Restore Case 4 original state
    db = SessionLocal()
    rep4 = db.query(IncidentReport).filter(IncidentReport.anonymous_token == "BSA-2026-P2L88").first()
    if rep4 and rep4.case_file:
        rep4.case_file.case_status = orig_status
        rep4.status = orig_rep_status
        m = db.query(MediationSession).filter(MediationSession.case_id == case4_id).order_by(MediationSession.created_at.desc()).first()
        if m:
            m.session_outcome = orig_outcome
            m.status = orig_med_status
        db.commit()
    db.close()


def _build_valid_mp4_bytes(duration_sec: float = 4.0) -> bytes:
    """Constructs a minimal valid ISO BMFF MP4 buffer with ftyp + moov/mvhd duration box (> 1 KB)."""
    import struct

    ftyp = struct.pack(">I4s4sI8s", 24, b"ftyp", b"mp42", 0, b"mp42isom")
    # mvhd version 0: 4 bytes version/flags + 8 bytes times + 4 bytes timescale + 4 bytes duration + padding
    timescale = 1000
    duration = int(duration_sec * timescale)
    mvhd_body = struct.pack(">IIIIII", 0, 0, 0, timescale, duration, 0x00010000) + (b"\x00" * 76)
    mvhd = struct.pack(">I4s", 8 + len(mvhd_body), b"mvhd") + mvhd_body
    moov = struct.pack(">I4s", 8 + len(mvhd), b"moov") + mvhd
    mdat_payload = b"\xAB" * 2048
    mdat = struct.pack(">I4s", 8 + len(mdat_payload), b"mdat") + mdat_payload
    return ftyp + moov + mdat


def _build_active_wav_bytes(duration_sec: float = 1.5, sample_rate: int = 8000) -> bytes:
    """Constructs a valid 16-bit mono PCM WAV buffer with an active 440 Hz tone."""
    import math
    import struct
    import wave

    buf = io.BytesIO()
    num_samples = int(duration_sec * sample_rate)
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        frames = bytearray()
        for i in range(num_samples):
            val = int(12000 * math.sin(2.0 * math.pi * 440.0 * (i / sample_rate)))
            frames.extend(struct.pack("<h", val))
        wf.writeframes(bytes(frames))
    return buf.getvalue()


def _build_patterned_image_bytes(size=(800, 600)) -> bytes:
    """Constructs a realistic non-blank chat screenshot PNG with high pixel variance."""
    from PIL import ImageDraw

    img = Image.new("RGB", size, color=(24, 32, 54))
    draw = ImageDraw.Draw(img)
    draw.rectangle([(40, 40), (size[0] - 40, size[1] - 40)], outline=(72, 202, 228), width=4)
    draw.rectangle([(80, 120), (540, 220)], fill=(239, 71, 111))
    draw.rectangle([(220, 280), (720, 380)], fill=(245, 247, 250))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    img.close()
    return buf.getvalue()


def test_gemini_encode_media_part_image_video_audio(tmp_path):
    import base64
    from app.services.gemini_client import _encode_media_part

    img_path = tmp_path / "chat_capture.png"
    img_path.write_bytes(_build_patterned_image_bytes())

    vid_path = tmp_path / "hallway_incident.mp4"
    vid_path.write_bytes(_build_valid_mp4_bytes(4.2))

    aud_path = tmp_path / "gate_threat.wav"
    aud_path.write_bytes(_build_active_wav_bytes(1.5))

    img_part = _encode_media_part(str(img_path))
    assert img_part is not None
    assert img_part["inlineData"]["mimeType"] == "image/jpeg"
    assert len(base64.b64decode(img_part["inlineData"]["data"])) > 100

    vid_part = _encode_media_part(str(vid_path))
    assert vid_part is not None
    assert vid_part["inlineData"]["mimeType"] == "video/mp4"
    assert base64.b64decode(vid_part["inlineData"]["data"])[4:8] == b"ftyp"

    aud_part = _encode_media_part(str(aud_path))
    assert aud_part is not None
    assert aud_part["inlineData"]["mimeType"] == "audio/wav"
    assert base64.b64decode(aud_part["inlineData"]["data"])[:4] == b"RIFF"


def test_multimodal_triage_valid_image_video_audio_offline_honest_fallback(tmp_path, monkeypatch):
    monkeypatch.setattr("app.services.ai_triage.settings.GEMINI_API_KEY", "")
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)

    img_path = tmp_path / "screenshot.png"
    img_path.write_bytes(_build_patterned_image_bytes())

    vid_path = tmp_path / "shoving_clip.mp4"
    vid_path.write_bytes(_build_valid_mp4_bytes(4.2))

    aud_path = tmp_path / "voice_threat.wav"
    aud_path.write_bytes(_build_active_wav_bytes(2.0))

    base_desc = "Classmates shoved me in the hallway and sent threatening messages on Messenger."
    without_media = analyze_incident_report(
        description=base_desc,
        bullying_type="Physical",
        location="Hallway",
        frequency="A few times",
        educational_level="K12_BasicEd",
        has_image_evidence=False,
    )
    with_media = analyze_incident_report(
        description=base_desc,
        bullying_type="Physical",
        location="Hallway",
        frequency="A few times",
        educational_level="K12_BasicEd",
        has_image_evidence=True,
        media_paths=[str(img_path), str(vid_path), str(aud_path)],
    )

    # Honest offline fallback: NO blind threat/credibility bonuses when Cloud Vision AI is offline
    assert with_media["threat_score"] == without_media["threat_score"]
    assert with_media["credibility_score"] <= 65
    assert with_media["image_authenticity"] == "UNVERIFIED_OFFLINE"
    assert with_media["authenticity_assessment"] == "Needs Verification"
    assert "Alignment: UNVERIFIED_OFFLINE |" in with_media["web_forensics_notes"]
    assert with_media["media_analyzed"] == {"image": 1, "video": 1, "audio": 1, "total": 3}

    analysis_lower = with_media["image_analysis"].lower()
    assert "offline container check only" in analysis_lower
    assert "cloud vision ai offline" in analysis_lower
    assert "image" in analysis_lower
    assert "mp4" in analysis_lower or "video" in analysis_lower
    assert "wav" in analysis_lower or "audio" in analysis_lower
    assert "threat corroboration" not in with_media["reasoning"].lower()


def test_multimodal_triage_corrupt_video_and_blank_image_auto_quarantines(tmp_path, monkeypatch):
    import os
    from app.database.connection import SessionLocal
    from app.database.models import User, IncidentReport, Evidence

    monkeypatch.setattr("app.services.ai_triage.settings.GEMINI_API_KEY", "")
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)

    # 1. Corrupted / spoofed MP4 (invalid magic bytes)
    corrupt_mp4 = tmp_path / "spoofed_clip.mp4"
    corrupt_mp4.write_bytes(b"NOT_A_REAL_VIDEO_CONTAINER" * 30)

    corrupt_res = analyze_incident_report(
        description="Someone pushed me in the 2nd floor hallway during recess yesterday.",
        bullying_type="Physical",
        location="Hallway",
        frequency="Once",
        educational_level="K12_BasicEd",
        has_image_evidence=True,
        media_paths=[str(corrupt_mp4)],
    )
    assert corrupt_res["credibility_score"] <= 25
    assert corrupt_res["authenticity_assessment"] == "Suspected False / Malicious"
    assert corrupt_res["image_authenticity"] == "UNRELATED_OR_STAGED_MEDIA"

    # 2. Blank flat single-color image
    blank_img_path = tmp_path / "blank_screen.png"
    blank_img = Image.new("RGB", (800, 600), color=(128, 128, 128))
    blank_img.save(str(blank_img_path), format="PNG")
    blank_img.close()

    blank_res = analyze_incident_report(
        description="Someone mocked me in the cafeteria during lunch period.",
        bullying_type="Verbal",
        location="Cafeteria",
        frequency="Once",
        educational_level="K12_BasicEd",
        has_image_evidence=True,
        media_paths=[str(blank_img_path)],
    )
    assert blank_res["credibility_score"] <= 25
    assert blank_res["authenticity_assessment"] == "Suspected False / Malicious"
    assert blank_res["image_authenticity"] == "UNRELATED_OR_STAGED_MEDIA"

    # 3. Submitting corrupted MP4 via POST /api/v1/reports auto-quarantines the case
    db = SessionLocal()
    student = db.query(User).filter(User.student_id_number == "23804800").first()
    if student:
        for rep in db.query(IncidentReport).filter(IncidentReport.student_user_id == student.user_id).all():
            db.delete(rep)
        db.commit()
    db.close()

    login_res = client.post("/api/v1/auth/student-login", json={
        "student_id_number": "23804800",
        "password": "StudentPass123!"
    })
    assert login_res.status_code == 200
    student_headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

    upload_res = client.post(
        "/api/v1/evidence/upload",
        files={"file": ("spoofed_clip.mp4", b"NOT_A_REAL_VIDEO_CONTAINER" * 30, "video/mp4")},
        data={"report_id": "0"},
    )
    assert upload_res.status_code == 200
    ev_id = upload_res.json()["evidence_id"]
    uploaded_path = upload_res.json()["file_path"]

    submit_res = client.post(
        "/api/v1/reports",
        headers=student_headers,
        json={
            "school_id": 1,
            "title": "Hallway video report",
            "description": "Someone pushed me near the stairs after class today.",
            "bullying_type": "Physical",
            "location": "Hallway",
            "frequency": "Once",
            "educational_level": "K12_BasicEd",
            "evidence_ids": [ev_id],
        },
    )
    assert submit_res.status_code == 200
    s_data = submit_res.json()
    assert s_data["credibility_score"] <= 25
    assert s_data["authenticity_assessment"] == "Suspected False / Malicious"

    db = SessionLocal()
    created_rep = db.query(IncidentReport).filter(IncidentReport.report_id == s_data["report_id"]).first()
    assert created_rep is not None and created_rep.case_file is not None
    assert created_rep.case_file.case_status == "QUARANTINED"
    # Clean up test report and uploaded evidence file
    db.delete(created_rep)
    ev = db.query(Evidence).filter(Evidence.evidence_id == ev_id).first()
    if ev:
        db.delete(ev)
    db.commit()
    db.close()
    if uploaded_path and os.path.exists(uploaded_path):
        os.remove(uploaded_path)


def test_reanalyze_triage_case3_voicemail_wav(monkeypatch):
    from app.database.connection import SessionLocal
    from app.database.models import IncidentReport

    monkeypatch.setattr("app.services.ai_triage.settings.GEMINI_API_KEY", "")
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)

    osa_login = client.post("/api/v1/auth/login", json={
        "email": "counselor.osa@bravespace.edu",
        "password": "CounselorPass123!"
    })
    assert osa_login.status_code == 200
    osa_headers = {"Authorization": f"Bearer {osa_login.json()['access_token']}"}

    db = SessionLocal()
    rep3 = db.query(IncidentReport).filter(IncidentReport.anonymous_token == "BSA-2026-C9V33").first()
    assert rep3 is not None
    report_id = rep3.report_id
    orig_triage = {
        "severity_level": rep3.ai_triage.severity_level,
        "threat_score": rep3.ai_triage.threat_score,
        "credibility_score": rep3.ai_triage.credibility_score,
        "authenticity_assessment": rep3.ai_triage.authenticity_assessment,
        "image_authenticity": rep3.ai_triage.image_authenticity,
        "web_forensics_notes": rep3.ai_triage.web_forensics_notes,
        "sentiment_score": rep3.ai_triage.sentiment_score,
        "text_analysis": rep3.ai_triage.text_analysis,
        "image_analysis": rep3.ai_triage.image_analysis,
        "categorization": rep3.ai_triage.categorization,
        "confidence_score": rep3.ai_triage.confidence_score,
        "routed_department": rep3.ai_triage.routed_department,
        "reasoning": rep3.ai_triage.reasoning,
        "recommended_actions": rep3.ai_triage.recommended_actions,
    } if rep3.ai_triage else None
    db.close()

    res = client.post(f"/api/v1/triage/re-analyze/{report_id}", headers=osa_headers)
    assert res.status_code == 200
    body = res.json()

    assert body["threat_score"] >= 70
    assert body["credibility_score"] <= 65
    assert body["image_authenticity"] == "UNVERIFIED_OFFLINE"
    assert body["authenticity_assessment"] == "Needs Verification"
    assert body["routed_department"] == "College_OSA"
    assert "case_status" in body
    assert "image_analysis" in body and "wav" in body["image_analysis"].lower()
    assert "cloud vision ai offline" in body["image_analysis"].lower()
    assert "web_forensics_notes" in body and "wav" in body["web_forensics_notes"].lower()
    assert "Alignment: UNVERIFIED_OFFLINE |" in body["web_forensics_notes"]
    assert "text_analysis" in body and len(body["text_analysis"]) > 10
    assert "recommended_actions" in body and len(body["recommended_actions"]) > 10
    assert body["media_analyzed"]["audio"] >= 1

    # Restore original seeded Case 3 triage values so DB stays in clean demo state
    if orig_triage:
        db = SessionLocal()
        rep3 = db.query(IncidentReport).filter(IncidentReport.report_id == report_id).first()
        if rep3 and rep3.ai_triage:
            for k, v in orig_triage.items():
                setattr(rep3.ai_triage, k, v)
            db.commit()
        db.close()


def test_tung_mp4_offline_cebuano_honest_fallback(tmp_path, monkeypatch):
    import os

    monkeypatch.setattr("app.services.ai_triage.settings.GEMINI_API_KEY", "")
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)

    real_tung_path = r"C:\Users\auron\.gemini\antigravity\brain\7df8515e-221c-42d7-94b9-3ad3c3bef7ab\.user_uploaded\media_1797470003568_7597555a.mp4"
    if os.path.exists(real_tung_path):
        vid_path = real_tung_path
    else:
        fallback_vid = tmp_path / "tung.mp4"
        fallback_vid.write_bytes(_build_valid_mp4_bytes(6.0))
        vid_path = str(fallback_vid)

    res = analyze_incident_report(
        description="Gi sumbag akong likod",
        bullying_type="Verbal",
        location="Hallway",
        frequency="Once",
        educational_level="K12_BasicEd",
        has_image_evidence=True,
        media_paths=[vid_path],
    )

    assert res["categorization"] == "Physical Bullying (RA 10627 Sec. 2a)"
    assert res["routed_department"] == "K12_BasicEd"
    assert res["image_authenticity"] == "UNVERIFIED_OFFLINE"
    assert res["credibility_score"] <= 65
    assert res["credibility_score"] < 90
    assert res["authenticity_assessment"] == "Needs Verification"
    assert "Cloud Vision AI Offline" in res["image_analysis"]
    assert "Alignment: UNVERIFIED_OFFLINE |" in res["web_forensics_notes"]
    assert "manual counselor review" in res["reasoning"].lower()
    assert "threat corroboration" not in res["reasoning"].lower()


def test_gemini_meme_tung_tung_sahur_verdict_and_auto_quarantine(tmp_path, monkeypatch):
    import json
    import os
    from app.database.connection import SessionLocal
    from app.database.models import User, IncidentReport, Evidence

    monkeypatch.setattr("app.services.ai_triage.settings.GEMINI_API_KEY", "test-mock-gemini-key")

    meme_observation = (
        "Based on the attached video, this appears to be the popular 'Tung Tung Sahur' internet brainrot meme "
        "rather than any real physical assault or bullying incident. Because the video has nothing to do with "
        "the claim 'Gi sumbag akong likod', the report is likely false or a prank."
    )
    # Intentionally supply inflated raw scores to verify strict post-processing hard calibration
    mock_gemini_payload = json.dumps({
        "severity_level": "High",
        "threat_score": 72,
        "credibility_score": 45,
        "authenticity_assessment": "Needs Verification",
        "image_authenticity": "AUTHENTIC_CAPTURE",
        "evidence_alignment": "MEME_OR_TROLL_MEDIA",
        "media_observation": meme_observation,
        "web_forensics_notes": "Video content is a viral meme clip unrelated to any school incident.",
        "sentiment_score": -0.2,
        "categorization": "Physical Bullying (RA 10627 Sec. 2a)",
        "confidence_score": 0.94,
        "routed_department": "College_OSA",  # Should be overridden strictly to K12_BasicEd
        "reasoning": "The written Cebuano text alleges a punch to the back, but the video contradicts it.",
        "recommended_actions": "1. Place in quarantine queue for brief counselor verification.",
        "text_analysis": "Short Cebuano physical assault claim ('Gi sumbag akong likod').",
        "image_analysis": "Surreal AI-generated animated wooden meme figure with comedic audio.",
    })
    monkeypatch.setattr(
        "app.services.gemini_client.generate_gemini_content",
        lambda **kwargs: mock_gemini_payload,
    )

    real_tung_path = r"C:\Users\auron\.gemini\antigravity\brain\7df8515e-221c-42d7-94b9-3ad3c3bef7ab\.user_uploaded\media_1797470003568_7597555a.mp4"
    if os.path.exists(real_tung_path):
        with open(real_tung_path, "rb") as f:
            vid_bytes = f.read()
    else:
        vid_bytes = _build_valid_mp4_bytes(6.0)

    # Clear student 23804800 weekly quota
    db = SessionLocal()
    student = db.query(User).filter(User.student_id_number == "23804800").first()
    if student:
        for rep in db.query(IncidentReport).filter(IncidentReport.student_user_id == student.user_id).all():
            db.delete(rep)
        db.commit()
    db.close()

    login_res = client.post("/api/v1/auth/student-login", json={
        "student_id_number": "23804800",
        "password": "StudentPass123!"
    })
    assert login_res.status_code == 200
    student_headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

    upload_res = client.post(
        "/api/v1/evidence/upload",
        files={"file": ("tung.mp4", vid_bytes, "video/mp4")},
        data={"report_id": "0"},
    )
    assert upload_res.status_code == 200
    ev_id = upload_res.json()["evidence_id"]
    uploaded_path = upload_res.json()["file_path"]

    # 1. Submit via POST /api/v1/reports -> must calibrate low & auto-quarantine
    submit_res = client.post(
        "/api/v1/reports",
        headers=student_headers,
        json={
            "school_id": 1,
            "title": "Hallway incident",
            "description": "Gi sumbag akong likod",
            "bullying_type": "Physical",
            "location": "Hallway",
            "frequency": "Once",
            "educational_level": "K12_BasicEd",
            "evidence_ids": [ev_id],
        },
    )
    assert submit_res.status_code == 200
    s_data = submit_res.json()
    report_id = s_data["report_id"]
    assert s_data["credibility_score"] <= 18
    assert s_data["threat_score"] <= 22
    assert s_data["severity_tier"] == "Low"
    assert s_data["authenticity_assessment"] == "Suspected False / Malicious"
    assert s_data["routed_department"] == "K12_BasicEd"

    db = SessionLocal()
    rep = db.query(IncidentReport).filter(IncidentReport.report_id == report_id).first()
    assert rep is not None and rep.ai_triage is not None and rep.case_file is not None
    assert rep.ai_triage.image_authenticity == "UNRELATED_OR_STAGED_MEDIA"
    assert "Tung Tung Sahur" in rep.ai_triage.reasoning
    assert "Tung Tung Sahur" in rep.ai_triage.image_analysis
    assert "Alignment: MEME_OR_TROLL_MEDIA |" in rep.ai_triage.web_forensics_notes
    assert rep.case_file.case_status == "QUARANTINED"

    # 2. Reset case_status to ACTIVE and verify POST /api/v1/triage/re-analyze/{id} re-quarantines it
    rep.case_file.case_status = "ACTIVE"
    db.commit()
    db.close()

    k12_login = client.post("/api/v1/auth/login", json={
        "email": "counselor.k12@bravespace.edu",
        "password": "CounselorPass123!"
    })
    assert k12_login.status_code == 200
    k12_headers = {"Authorization": f"Bearer {k12_login.json()['access_token']}"}

    reanalyze_res = client.post(f"/api/v1/triage/re-analyze/{report_id}", headers=k12_headers)
    assert reanalyze_res.status_code == 200
    r_data = reanalyze_res.json()
    assert r_data["credibility_score"] <= 18
    assert r_data["threat_score"] <= 22
    assert r_data["severity_level"] == "Low"
    assert r_data["authenticity_assessment"] == "Suspected False / Malicious"
    assert r_data["image_authenticity"] == "UNRELATED_OR_STAGED_MEDIA"
    assert r_data["routed_department"] == "K12_BasicEd"
    assert r_data["case_status"] == "QUARANTINED"
    assert "Tung Tung Sahur" in r_data["reasoning"]
    assert "Tung Tung Sahur" in r_data["image_analysis"]
    assert "Alignment: MEME_OR_TROLL_MEDIA |" in r_data["web_forensics_notes"]

    db = SessionLocal()
    rep_after = db.query(IncidentReport).filter(IncidentReport.report_id == report_id).first()
    assert rep_after is not None and rep_after.case_file is not None
    assert rep_after.case_file.case_status == "QUARANTINED"
    assert "[AI Multimodal Re-Analysis Quarantine]" in (rep_after.case_file.case_notes or "")

    # Clean up test report and uploaded evidence file
    db.delete(rep_after)
    ev = db.query(Evidence).filter(Evidence.evidence_id == ev_id).first()
    if ev:
        db.delete(ev)
    db.commit()
    db.close()
    if uploaded_path and os.path.exists(uploaded_path):
        os.remove(uploaded_path)


def test_gemini_aligned_corroborated_and_partially_aligned(tmp_path, monkeypatch):
    import json

    monkeypatch.setattr("app.services.ai_triage.settings.GEMINI_API_KEY", "test-mock-gemini-key")

    vid_path = tmp_path / "real_hallway_assault.mp4"
    vid_path.write_bytes(_build_valid_mp4_bytes(5.0))

    aligned_payload = json.dumps({
        "severity_level": "Critical",
        "threat_score": 89,
        "credibility_score": 82,
        "authenticity_assessment": "Plausible / Corroborated",
        "image_authenticity": "AUTHENTIC_CAPTURE",
        "evidence_alignment": "ALIGNED_CORROBORATED",
        "media_observation": "Based on the attached video, the footage clearly shows two students cornering and punching a classmate near the hallway lockers.",
        "web_forensics_notes": "Genuine handheld phone capture matching the reported physical assault.",
        "sentiment_score": -0.9,
        "categorization": "Physical Bullying (RA 10627 Sec. 2a)",
        "confidence_score": 0.97,
        "routed_department": "K12_BasicEd",
        "reasoning": "Physical assault directly confirmed by video footage.",
        "recommended_actions": "1. Initiate immediate safety plan within 2 hours.",
        "text_analysis": "Clear distress and physical violence report.",
        "image_analysis": "Handheld corridor clip showing repeated shoving and punching.",
    })
    monkeypatch.setattr(
        "app.services.gemini_client.generate_gemini_content",
        lambda **kwargs: aligned_payload,
    )

    res = analyze_incident_report(
        description="Gi sumbag akong likod sa hallway sa duha ka estudyante.",
        bullying_type="Physical",
        location="Hallway",
        frequency="Ongoing",
        educational_level="K12_BasicEd",
        has_image_evidence=True,
        media_paths=[str(vid_path)],
    )
    assert res["credibility_score"] >= 85
    assert res["credibility_score"] <= 98
    assert res["authenticity_assessment"] == "High Reliability"
    assert res["image_authenticity"] == "AUTHENTIC_CAPTURE"
    assert "Alignment: ALIGNED_CORROBORATED |" in res["web_forensics_notes"]
    assert "[Gemini Video/Audio/Vision Verdict]" in res["image_analysis"]
    assert "cornering and punching" in res["reasoning"]
    assert "cornering and punching" in res["image_analysis"]

    # Also verify PARTIALLY_ALIGNED caps credibility <= 72 and downgrades High Reliability
    partial_payload = json.dumps({
        "severity_level": "Moderate",
        "threat_score": 52,
        "credibility_score": 88,
        "authenticity_assessment": "High Reliability",
        "image_authenticity": "AUTHENTIC_CAPTURE",
        "evidence_alignment": "PARTIALLY_ALIGNED",
        "media_observation": "Based on the attached video, the footage shows a crowded school hallway, though the actual strike is obscured.",
        "web_forensics_notes": "Authentic hallway clip, partial visual corroboration.",
        "sentiment_score": -0.5,
        "categorization": "Physical Bullying (RA 10627 Sec. 2a)",
        "confidence_score": 0.85,
        "routed_department": "K12_BasicEd",
        "reasoning": "Hallway context matches, counselor follow-up needed.",
        "recommended_actions": "1. Review video with student.",
        "text_analysis": "Physical assault claim.",
        "image_analysis": "Crowd visible in hallway; specific impact not clearly visible.",
    })
    monkeypatch.setattr(
        "app.services.gemini_client.generate_gemini_content",
        lambda **kwargs: partial_payload,
    )

    partial_res = analyze_incident_report(
        description="Gi sumbag akong likod sa hallway.",
        bullying_type="Physical",
        location="Hallway",
        frequency="Once",
        educational_level="K12_BasicEd",
        has_image_evidence=True,
        media_paths=[str(vid_path)],
    )
    assert partial_res["credibility_score"] <= 72
    assert partial_res["authenticity_assessment"] == "Needs Verification"
    assert "Alignment: PARTIALLY_ALIGNED |" in partial_res["web_forensics_notes"]
