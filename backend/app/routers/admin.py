from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query, Request
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.database.models import User, AuditLog, School
from app.schemas.pydantic_models import UserCreate, UserUpdate, UserOut, AuditLogOut, SystemSettingsSchema
from app.routers.auth import get_current_user, require_admin
from app.core.security import get_password_hash
from app.core.config import settings, BASE_DIR
from app.services.audit_service import log_audit_event

router = APIRouter(prefix="/admin", tags=["System Administration & Staff Management"])

# --- Staff Management CRUD ---
@router.get("/staff", response_model=List[UserOut])
def list_staff(
    department: Optional[str] = Query(None),
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    query = db.query(User)
    if department and department != "All":
        query = query.filter(User.department == department)
    return query.order_by(User.created_at.desc()).all()

@router.post("/staff", response_model=UserOut)
def create_staff_account(
    staff_in: UserCreate,
    request: Request,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    existing = db.query(User).filter(User.email == staff_in.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A staff account with this email already exists."
        )

    new_user = User(
        school_id=staff_in.school_id or 1,
        first_name=staff_in.first_name,
        last_name=staff_in.last_name,
        email=staff_in.email,
        password_hash=get_password_hash(staff_in.password),
        role=staff_in.role,
        department=staff_in.department,
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="CREATE_STAFF",
        module="STAFF_MANAGEMENT",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Created {new_user.role} account for {new_user.email} ({new_user.department})"
    )

    return new_user

@router.put("/staff/{user_id}", response_model=UserOut)
def update_staff_account(
    user_id: int,
    staff_update: UserUpdate,
    request: Request,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.user_id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Staff user not found")

    if staff_update.first_name:
        user.first_name = staff_update.first_name
    if staff_update.last_name:
        user.last_name = staff_update.last_name
    if staff_update.role:
        user.role = staff_update.role
    if staff_update.department:
        user.department = staff_update.department
    if staff_update.is_active is not None:
        user.is_active = staff_update.is_active
    if staff_update.password:
        user.password_hash = get_password_hash(staff_update.password)

    db.commit()
    db.refresh(user)

    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="UPDATE_STAFF",
        module="STAFF_MANAGEMENT",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Updated profile for staff member {user.email}"
    )

    return user

# --- Audit Logs Viewer ---
@router.get("/audit-logs", response_model=List[AuditLogOut])
def get_audit_logs(
    module: Optional[str] = Query(None),
    limit: int = Query(50, le=200),
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    query = db.query(AuditLog)
    if module and module != "All":
        query = query.filter(AuditLog.module == module)
    
    return query.order_by(AuditLog.timestamp.desc()).limit(limit).all()

# --- Module 6.6: Institutional System Settings Configuration ---
_system_settings = {
    "academic_year": "SY 2025-2026",
    "academic_term": "1st Semester",
    "calendar_start_date": "2025-08-15",
    "calendar_end_date": "2026-06-30",
    "critical_alert_notifications": True,
    "counselor_email_alerts": True,
    "sms_hotline_relay": False,
    "sla_response_threshold_hours": 4,
    "department_tags": ["K12_BasicEd", "College_OSA", "Senior_High", "Maritime_College"],
    "gemini_api_key": settings.GEMINI_API_KEY,
    "gemini_model": settings.GEMINI_MODEL
}

@router.get("/settings", response_model=SystemSettingsSchema)
def get_system_settings(
    current_user: User = Depends(require_admin)
):
    """Module 6.6: Institutional configuration panel for adjusting school calendar dates, notification preferences, and department tags."""
    _system_settings["gemini_api_key"] = settings.GEMINI_API_KEY
    _system_settings["gemini_model"] = settings.GEMINI_MODEL
    return _system_settings

@router.put("/settings", response_model=SystemSettingsSchema)
def update_system_settings(
    settings_in: SystemSettingsSchema,
    request: Request,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Module 6.6: Update system configuration with audit tracking and Gemini API integration."""
    global _system_settings
    _system_settings = settings_in.model_dump()
    
    if settings_in.gemini_api_key is not None:
        settings.GEMINI_API_KEY = settings_in.gemini_api_key
        settings.GEMINI_MODEL = settings_in.gemini_model or "gemini-1.5-flash"
        # Write to .env file for persistence across server restarts
        try:
            env_path = BASE_DIR / ".env"
            with open(env_path, "w", encoding="utf-8") as f:
                f.write(f"GEMINI_API_KEY={settings.GEMINI_API_KEY}\n")
                f.write(f"GEMINI_MODEL={settings.GEMINI_MODEL}\n")
        except Exception as e:
            print(f"[Admin Settings Warning]: Could not persist to .env: {e}")
    
    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="UPDATE_SYSTEM_SETTINGS",
        module="SYSTEM_ADMINISTRATION",
        user_id=current_user.user_id,
        user_email=current_user.email,
        ip_address=client_ip,
        details=f"Updated institutional system settings: {settings_in.academic_year}, Gemini Multimodal AI configured: {bool(settings_in.gemini_api_key)}"
    )
    
    return _system_settings

