
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database import get_db
from app.models import Users, RefreshTokens

from app.schemas import (
    UserRegister,
    UserResponse,
    UserLogin,
    TokenResponse,
    RefreshTokenRequest,
    LogoutRequest
)

from app.security import (
    hash_password,
    verify_password,
    create_access_token,
    create_refresh_token,
    hash_refresh_token,
    ACCESS_TOKEN_EXPIRE_MINUTES,
    REFRESH_TOKEN_EXPIRE_DAYS
)

from app.dependencies import (
    get_current_user,
    require_roles
)


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


from app.models import AuditLogs
from app.schemas import RescueTeamRegister
from app.schemas import UserStatusUpdate

# =====================================================
# 1. USER REGISTRATION
# =====================================================

@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def register_user(
    user_data: UserRegister,
    db: Session = Depends(get_db)
):

    email = user_data.email.strip().lower()

    # Basic email validation
    if (
        "@" not in email
        or "." not in email.split("@")[-1]
        or " " in email
    ):
        raise HTTPException(
            status_code=400,
            detail="Please provide a valid email address."
        )

    # Check existing account
    existing_user = db.query(Users).filter(
        Users.email == email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists."
        )

    # Hash password
    password_hash = hash_password(user_data.password)

    # Public registration always creates USER role
    new_user = Users(
        name=user_data.name.strip(),
        email=email,
        password_hash=password_hash,
        phone=user_data.phone,
        role="USER",
        status="ACTIVE"
    )

    try:
        db.add(new_user)
        db.commit()
        db.refresh(new_user)

        return new_user

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Unable to register. This email may already be registered."
        )

    except Exception:
        db.rollback()
        raise


# =====================================================
# 2. USER LOGIN
# =====================================================

@router.post(
    "/login",
    response_model=TokenResponse
)
def login_user(
    login_data: UserLogin,
    db: Session = Depends(get_db)
):

    email = login_data.email.strip().lower()

    # Find user
    user = db.query(Users).filter(
        Users.email == email
    ).first()

    # Verify credentials
    if not user or not verify_password(
        login_data.password,
        user.password_hash
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    # Check account status
    if user.status != "ACTIVE":
        raise HTTPException(
            status_code=403,
            detail="Your account is not active. Please contact the administrator."
        )

    # Generate access token
    access_token = create_access_token(
        user_id=user.id,
        role=user.role
    )

    # Generate refresh token
    refresh_token = create_refresh_token()

    # Store only the hashed refresh token
    stored_token = RefreshTokens(
        user_id=user.id,
        token_hash=hash_refresh_token(refresh_token),
        expires_at=(
            datetime.now(timezone.utc).replace(tzinfo=None)
            + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
        )
    )

    try:
        db.add(stored_token)
        db.commit()

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to create login session."
        )

    # Return both tokens
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "user": user
    }


# =====================================================
# 3. REFRESH ACCESS TOKEN
# =====================================================

@router.post(
    "/refresh",
    response_model=TokenResponse
)
def refresh_access_token(
    request: RefreshTokenRequest,
    db: Session = Depends(get_db)
):

    now = datetime.now(timezone.utc).replace(tzinfo=None)

    # Hash submitted refresh token
    token_hash = hash_refresh_token(
        request.refresh_token
    )

    # Find active refresh token
    stored_token = db.query(RefreshTokens).filter(
        RefreshTokens.token_hash == token_hash,
        RefreshTokens.revoked_at.is_(None)
    ).first()

    # Validate token
    if (
        not stored_token
        or stored_token.expires_at <= now
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid, expired or revoked refresh token."
        )

    # Find associated user
    user = db.query(Users).filter(
        Users.id == stored_token.user_id
    ).first()

    if not user or user.status != "ACTIVE":
        raise HTTPException(
            status_code=403,
            detail="Your account is not active."
        )

    # Revoke previous refresh token
    stored_token.revoked_at = now

    # Generate new access token
    new_access_token = create_access_token(
        user_id=user.id,
        role=user.role
    )

    # Generate new refresh token
    new_refresh_token = create_refresh_token()

    # Store hash of new refresh token
    new_stored_token = RefreshTokens(
        user_id=user.id,
        token_hash=hash_refresh_token(new_refresh_token),
        expires_at=(
            now + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
        )
    )

    try:
        db.add(new_stored_token)
        db.commit()

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to renew login session."
        )

    return {
        "access_token": new_access_token,
        "refresh_token": new_refresh_token,
        "token_type": "bearer",
        "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "user": user
    }


# =====================================================
# 4. USER LOGOUT
# =====================================================

@router.post("/logout")
def logout_user(
    request: LogoutRequest,
    db: Session = Depends(get_db)
):

    token_hash = hash_refresh_token(
        request.refresh_token
    )

    stored_token = db.query(RefreshTokens).filter(
        RefreshTokens.token_hash == token_hash,
        RefreshTokens.revoked_at.is_(None)
    ).first()

    if stored_token:

        stored_token.revoked_at = (
            datetime.now(timezone.utc).replace(tzinfo=None)
        )

        db.commit()

    return {
        "status": "success",
        "message": "Logout completed. Refresh token revoked."
    }


# =====================================================
# 5. GET CURRENT LOGGED-IN USER
# =====================================================

@router.get(
    "/me",
    response_model=UserResponse
)
def get_my_profile(
    current_user=Depends(get_current_user)
):

    return current_user


# =====================================================
# 6. USER-ONLY ACCESS
# =====================================================

@router.get("/user-area")
def user_area(
    current_user=Depends(require_roles("USER"))
):

    return {
        "message": "User access granted",
        "name": current_user.name,
        "role": current_user.role
    }


# =====================================================
# 7. ADMIN-ONLY ACCESS
# =====================================================

@router.get("/admin-area")
def admin_area(
    current_user=Depends(require_roles("ADMIN"))
):

    return {
        "message": "Admin access granted",
        "name": current_user.name,
        "role": current_user.role
    }


# =====================================================
# 8. RESCUE TEAM-ONLY ACCESS
# =====================================================

@router.get("/rescue-team-area")
def rescue_team_area(
    current_user=Depends(require_roles("RESCUE_TEAM"))
):

    return {
        "message": "Rescue Team access granted",
        "name": current_user.name,
        "role": current_user.role
    }

@router.post("/create-rescue-account", response_model=UserResponse, status_code=201)
def create_rescue_account(
    request: RescueTeamRegister,
    db: Session = Depends(get_db),
    current_admin=Depends(require_roles("ADMIN"))
):

    email = request.email.strip().lower()

    if "@" not in email or "." not in email.split("@")[-1]:
        raise HTTPException(
            status_code=400,
            detail="Please provide a valid email address."
        )

    existing_user = db.query(Users).filter(
        Users.email == email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists."
        )

    try:

        rescue_user = Users(
            name=request.name.strip(),
            email=email,
            password_hash=hash_password(request.password),
            phone=request.phone,
            role="RESCUE_TEAM",
            status="ACTIVE"
        )

        db.add(rescue_user)
        db.flush()

        audit_entry = AuditLogs(
            actor_id=current_admin.id,
            action="CREATE_RESCUE_TEAM_ACCOUNT",
            entity_type="USER",
            entity_id=rescue_user.id,
            details={
                "email": email,
                "role": "RESCUE_TEAM"
            }
        )

        db.add(audit_entry)

        db.commit()
        db.refresh(rescue_user)

        return rescue_user

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Unable to create account. Email may already exist."
        )

    except Exception:
        db.rollback()
        raise

@router.patch("/users/{user_id}/status", response_model=UserResponse)
def update_user_status(
    user_id: int,
    request: UserStatusUpdate,
    db: Session = Depends(get_db),
    current_admin=Depends(require_roles("ADMIN"))
):

    user = db.query(Users).filter(
        Users.id == user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found."
        )

    if user.role == "ADMIN":
        raise HTTPException(
            status_code=403,
            detail="Admin account status cannot be changed through this endpoint."
        )

    old_status = user.status
    new_status = request.status

    if old_status == new_status:
        return user

    try:

        user.status = new_status

        audit_entry = AuditLogs(
            actor_id=current_admin.id,
            action="UPDATE_USER_STATUS",
            entity_type="USER",
            entity_id=user.id,
            details={
                "old_status": old_status,
                "new_status": new_status
            }
        )

        db.add(audit_entry)
        db.commit()
        db.refresh(user)

        return user

    except Exception:
        db.rollback()
        raise