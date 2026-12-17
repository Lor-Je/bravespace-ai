from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.database.models import IncidentReport, AITriage, Case, User
from app.services.ai_triage import analyze_incident_report
from app.routers.auth import get_current_user
from app.services.audit_service import log_audit_event

router = APIRouter(prefix="/triage", tags=["Multimodal AI Triage"])


@router.post("/re-analyze/{report_id}")
def rerun_triage_analysis(
    report_id: int,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Reruns the Multimodal AI Triage Engine on an existing report using ALL attached
    evidence paths (images, videos, and audio clips).
    """
    report = db.query(IncidentReport).filter(IncidentReport.report_id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Incident report not found")

    media_paths = [str(ev.file_path) for ev in report.evidences if ev.file_path]
    has_media = len(media_paths) > 0 or len(report.evidences) > 0

    triage_result = analyze_incident_report(
        description=report.description,
        bullying_type=report.bullying_type,
        location=report.location,
        frequency=report.frequency,
        educational_level=report.educational_level,
        has_image_evidence=has_media,
        image_paths=media_paths,
        media_paths=media_paths,
    )

    triage = report.ai_triage
    if not triage:
        triage = AITriage(report_id=report.report_id)
        db.add(triage)

    default_img_auth = "UNVERIFIED_OFFLINE" if has_media else "NO_EVIDENCE_ATTACHED"
    triage.severity_level = triage_result["severity_level"]
    triage.threat_score = triage_result["threat_score"]
    triage.credibility_score = triage_result.get("credibility_score", 62 if has_media else 85)
    triage.authenticity_assessment = triage_result.get("authenticity_assessment", "Needs Verification" if has_media else "High Reliability")
    triage.image_authenticity = triage_result.get("image_authenticity", default_img_auth)
    triage.web_forensics_notes = triage_result.get("web_forensics_notes")
    triage.sentiment_score = triage_result["sentiment_score"]
    triage.text_analysis = triage_result["text_analysis"]
    triage.image_analysis = triage_result["image_analysis"]
    triage.categorization = triage_result["categorization"]
    triage.confidence_score = triage_result["confidence_score"]
    triage.routed_department = triage_result["routed_department"]
    triage.reasoning = triage_result["reasoning"]
    triage.recommended_actions = triage_result["recommended_actions"]

    # Auto-quarantine if multimodal re-analysis exposes low credibility or fake/meme/staged media
    case = report.case_file or db.query(Case).filter(Case.report_id == report.report_id).first()
    should_quarantine = (
        (triage.credibility_score < 30)
        or (triage.image_authenticity in ("SUSPECTED_INTERNET_STOCK", "FAKED_CHAT_GENERATOR", "UNRELATED_OR_STAGED_MEDIA"))
    )
    if case and should_quarantine and (case.case_status or "").upper() not in ("CLOSED", "DISMISSED"):
        case.case_status = "QUARANTINED"
        ts = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
        quarantine_note = (
            f"[{ts}] [AI Multimodal Re-Analysis Quarantine]: Automatically quarantined after multimodal re-analysis "
            f"(Credibility: {triage.credibility_score}/100, Verdict: {triage.authenticity_assessment}, "
            f"Media: {triage.image_authenticity})."
        )
        case.case_notes = f"{case.case_notes}\n{quarantine_note}".strip() if case.case_notes else quarantine_note

    db.commit()
    db.refresh(triage)
    if case:
        db.refresh(case)

    media_analyzed = triage_result.get("media_analyzed") or {
        "image": 0,
        "video": 0,
        "audio": 0,
        "total": len(media_paths),
    }

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="RERUN_AI_TRIAGE",
        module="AI_TRIAGE",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=(
            f"Re-analyzed Report #{report_id} ({media_analyzed.get('total', 0)} media file(s)). "
            f"New threat score: {triage.threat_score}/100, credibility: {triage.credibility_score}/100"
            + (f", case_status: {case.case_status}" if case else "")
        ),
    )

    return {
        "message": "AI triage analysis refreshed successfully.",
        "severity_level": triage.severity_level,
        "threat_score": triage.threat_score,
        "credibility_score": triage.credibility_score,
        "authenticity_assessment": triage.authenticity_assessment,
        "image_authenticity": triage.image_authenticity,
        "web_forensics_notes": triage.web_forensics_notes,
        "text_analysis": triage.text_analysis,
        "image_analysis": triage.image_analysis,
        "recommended_actions": triage.recommended_actions,
        "categorization": triage.categorization,
        "confidence_score": triage.confidence_score,
        "routed_department": triage.routed_department,
        "case_status": case.case_status if case else None,
        "reasoning": triage.reasoning,
        "media_analyzed": media_analyzed,
    }
