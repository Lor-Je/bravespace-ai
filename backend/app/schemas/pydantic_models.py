from typing import List, Optional, Any
from datetime import datetime
from pydantic import BaseModel, EmailStr, Field

# --- Auth Schemas ---
class TokenSchema(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class UserCreate(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    password: str
    role: str = "Counselor"  # "Admin", "Counselor"
    department: str = "K12_BasicEd"  # "K12_BasicEd", "College_OSA"
    school_id: Optional[int] = 1

class UserUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    role: Optional[str] = None
    department: Optional[str] = None
    is_active: Optional[bool] = None
    password: Optional[str] = None

class UserOut(BaseModel):
    user_id: int
    school_id: Optional[int]
    first_name: str
    last_name: str
    email: str
    role: str
    department: str
    is_active: bool
    created_at: Optional[datetime]

    class Config:
        from_attributes = True

# Update forward ref
TokenSchema.update_forward_refs()

# --- Report Submission Schemas ---
class ReportCreate(BaseModel):
    school_id: int = 1
    title: Optional[str] = "Incident Report"
    description: str
    bullying_type: str = "Verbal"  # Verbal, Physical, Cyber, Social, Sexual
    location: str = "Hallway"  # Hallway, Classroom, Cafeteria, Restroom, Online, Transport
    frequency: str = "Once"  # Once, Few, Ongoing
    date_of_incident: Optional[str] = None
    educational_level: str = "K12_BasicEd"  # K12_BasicEd, College_OSA
    evidence_ids: Optional[List[int]] = []

class ReportSubmitResponse(BaseModel):
    report_id: int
    anonymous_token: str
    status: str
    message: str
    severity_tier: str
    threat_score: int
    categorization: str
    routed_department: str
    created_at: datetime

# --- Student Public Status Tracker ---
class CaseMessageCreate(BaseModel):
    sender_type: str = "STUDENT"  # STUDENT or COUNSELOR
    sender_name: Optional[str] = "Anonymous Student"
    message_text: str

class CaseMessageOut(BaseModel):
    message_id: int
    report_id: int
    sender_type: str
    sender_name: str
    message_text: str
    created_at: datetime

    class Config:
        from_attributes = True

class PublicReportStatusOut(BaseModel):
    anonymous_token: str
    school_name: str
    bullying_type: str
    location: str
    frequency: str
    date_of_incident: Optional[str]
    educational_level: str
    status: str
    created_at: datetime
    severity_level: str
    categorization: str
    routed_department: str
    assigned_counselor_name: Optional[str]
    case_status: Optional[str]
    timeline: List[dict]
    messages: List[CaseMessageOut]
    support_hotlines: List[dict]

# --- Counselor & Admin Case Management ---
class AITriageOut(BaseModel):
    analysis_id: int
    report_id: int
    severity_level: str
    threat_score: int
    sentiment_score: float
    text_analysis: Optional[str]
    image_analysis: Optional[str]
    categorization: str
    confidence_score: float
    routed_department: str
    reasoning: Optional[str]
    recommended_actions: Optional[str]
    timestamp: datetime

    class Config:
        from_attributes = True

class EvidenceOut(BaseModel):
    evidence_id: int
    file_name: str
    file_path: str
    file_type: str
    file_size_kb: int
    exif_stripped: bool
    metadata_summary: Optional[str]
    uploaded_at: datetime

    class Config:
        from_attributes = True

class CaseDetailOut(BaseModel):
    case_id: int
    report_id: int
    anonymous_token: str
    school_id: int
    school_name: str
    title: Optional[str]
    description: str
    bullying_type: str
    location: str
    frequency: str
    date_of_incident: Optional[str]
    educational_level: str
    report_status: str
    case_status: str
    case_notes: Optional[str]
    closure_summary: Optional[str]
    assigned_counselor_id: Optional[int]
    assigned_counselor_name: Optional[str]
    opened_at: datetime
    resolved_at: Optional[datetime]
    triage: Optional[AITriageOut]
    evidences: List[EvidenceOut]
    mediation: Optional[dict]
    agreement: Optional[dict]
    messages: List[CaseMessageOut]

    class Config:
        from_attributes = True

class CaseUpdateStatus(BaseModel):
    case_status: str
    case_notes: Optional[str] = None
    closure_summary: Optional[str] = None

class AssignCounselorRequest(BaseModel):
    counselor_id: int

# --- Restorative Justice Workflow ---
class PreConferenceAssessmentRequest(BaseModel):
    victim_readiness: int = Field(..., ge=1, le=5)
    offender_accountability: int = Field(..., ge=1, le=5)
    power_imbalance_safe: bool = True
    voluntary_consent: bool = True
    pre_conference_notes: str

class MediationSessionCreate(BaseModel):
    conference_schedule: datetime
    session_outcome: str = "PENDING"  # PENDING, CONSENSUS_REACHED, PARTIAL_AGREEMENT, REFERRED_TO_DISCIPLINARY
    facilitator_notes: Optional[str] = None
    agreement_terms: Optional[str] = None
    follow_up_date: Optional[datetime] = None
    status: str = "SCHEDULED"

class BehavioralAgreementCreate(BaseModel):
    title: str = "Restorative Repair & Behavioral Agreement"
    offender_commitments: str
    repair_actions: str
    monitoring_frequency: str = "Bi-weekly"
    target_completion_date: Optional[datetime] = None
    compliance_status: str = "IN_PROGRESS"
    check_in_notes: Optional[str] = None

class CaseClosureRequest(BaseModel):
    closure_summary: str
    success_rating: int = Field(5, ge=1, le=5)

# --- Admin & Compliance ---
class ComplianceGenerateRequest(BaseModel):
    school_id: int = 1
    report_type: str = "DEPED_RA10627"  # DEPED_RA10627 or COLLEGE_OSA
    report_period: str = "SY 2025-2026 Quarter 1"
    case_id: Optional[int] = None

class AuditLogOut(BaseModel):
    log_id: int
    user_id: Optional[int]
    user_email: Optional[str]
    action: str
    module: str
    ip_address: str
    details: Optional[str]
    timestamp: datetime

    class Config:
        from_attributes = True

class AnalyticsOverview(BaseModel):
    total_reports: int
    pending_triage: int
    active_cases: int
    resolved_cases: int
    restorative_success_rate: float
    avg_response_hours: float
    critical_alerts_count: int
    severity_distribution: dict
    bullying_type_distribution: dict
    monthly_trends: List[dict]
    department_distribution: dict

class SystemSettingsSchema(BaseModel):
    academic_year: str = "SY 2025-2026"
    academic_term: str = "1st Semester"
    calendar_start_date: str = "2025-08-15"
    calendar_end_date: str = "2026-06-30"
    critical_alert_notifications: bool = True
    counselor_email_alerts: bool = True
    sms_hotline_relay: bool = False
    sla_response_threshold_hours: int = 4
    department_tags: List[str] = ["K12_BasicEd", "College_OSA", "Senior_High", "Maritime_College"]

