from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.database.models import User
from app.core.security import verify_password, create_access_token, decode_token
from app.schemas.pydantic_models import LoginRequest, TokenSchema, UserOut
from app.services.audit_service import log_audit_event

router = APIRouter(prefix="/auth", tags=["Authentication"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    payload = decode_token(token)
    if payload is None:
        raise credentials_exception
    user_id_str: str = payload.get("sub")
    if user_id_str is None:
        raise credentials_exception
    try:
        user_id = int(user_id_str)
    except ValueError:
        raise credentials_exception
    
    user = db.query(User).filter(User.user_id == user_id, User.is_active == True).first()
    if user is None:
        raise credentials_exception
    return user

def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access forbidden: Administrator role required"
        )
    return current_user

@router.post("/login", response_model=TokenSchema)
def login(login_data: LoginRequest, request: Request, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == login_data.email).first()
    if not user or not verify_password(login_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated. Please contact the administrator."
        )

    access_token = create_access_token(
        subject=user.user_id,
        role=user.role,
        department=user.department
    )

    # Log audit
    client_ip = request.client.host if request.client else "127.0.0.1"
    log_audit_event(
        db=db,
        action="LOGIN",
        module="AUTH",
        user_id=user.user_id,
        user_email=user.email,
        ip_address=client_ip,
        details=f"Successful login for {user.role} ({user.department})"
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }

@router.get("/me", response_model=UserOut)
def get_current_user_profile(current_user: User = Depends(get_current_user)):
    return current_user

@router.get("/personas")
def get_available_personas(db: Session = Depends(get_db)):
    """
    Returns pre-configured demo staff accounts for one-click UI role switching.
    """
    users = db.query(User).filter(User.is_active == True).all()
    personas = []
    for u in users:
        personas.append({
            "user_id": u.user_id,
            "name": f"{u.first_name} {u.last_name}",
            "email": u.email,
            "role": u.role,
            "department": u.department,
            "school_id": u.school_id
        })
    return personas
