
import uuid
from pathlib import Path
from typing import List, Optional

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    UploadFile,
    File,
    status
)
from fastapi.responses import FileResponse

from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from app.database import get_db
from app.dependencies import get_current_user
from app import models

from app.schemas import (
    IncidentCreate,
    IncidentResponse,
    IncidentVerificationRequest,
    IncidentManagementUpdate,
    IncidentUpdateResponse,
    IncidentStatusHistoryResponse
)


# =========================================================
# ROUTER CONFIGURATION
# =========================================================

router = APIRouter(
    prefix="/incidents",
    tags=["Incident Management"]
)


# =========================================================
# PHASE 5.7.4 - FILE UPLOAD CONFIGURATION
# =========================================================

UPLOAD_ROOT = (
    Path(__file__).resolve().parent.parent
    / "uploads"
    / "incidents"
)

MAX_UPLOAD_SIZE = 5 * 1024 * 1024  # 5 MB

ALLOWED_FILE_TYPES = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".pdf": "application/pdf"
}


def validate_file_content(extension: str, content: bytes) -> bool:
    """
    Validate uploaded file content using its actual
    file signature instead of trusting its filename.
    """

    if extension in [".jpg", ".jpeg"]:
        return content.startswith(b"\xff\xd8\xff")

    if extension == ".png":
        return content.startswith(b"\x89PNG\r\n\x1a\n")

    if extension == ".webp":
        return (
            len(content) >= 12
            and content.startswith(b"RIFF")
            and content[8:12] == b"WEBP"
        )

    if extension == ".pdf":
        return content.startswith(b"%PDF-")

    return False


# =========================================================
# COMMON HELPER FUNCTIONS
# =========================================================

def build_incident_response(incident):
    """
    Convert an incident database record into
    the IncidentResponse schema.
    """

    return IncidentResponse(
        id=incident.id,
        reported_by=incident.reported_by,
        disaster_type_id=incident.disaster_type_id,
        title=incident.title,
        description=incident.description,
        severity=incident.severity,
        status=incident.status,
        latitude=incident.latitude,
        longitude=incident.longitude,
        location_description=incident.location_description,
        is_simulated=bool(incident.is_simulated),
        created_at=incident.created_at,
        updated_at=incident.updated_at
    )


def validate_pagination(skip: int, limit: int):
    """
    Validate pagination values.
    """

    if skip < 0 or limit < 1 or limit > 100:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                "Invalid pagination values. "
                "Limit must be between 1 and 100."
            )
        )


def check_incident_history_access(incident, current_user):
    """
    Check whether a user can access incident updates
    and status history.

    ADMIN:
        Can access all incidents.

    USER:
        Can access only their own incidents.
        Returns 404 for another user's incident.

    RESCUE_TEAM:
        Can access VERIFIED and IN_PROGRESS incidents.
    """

    if current_user.role == "ADMIN":
        return

    elif current_user.role == "USER":

        if incident.reported_by != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Incident not found."
            )

    elif current_user.role == "RESCUE_TEAM":

        if incident.status not in ["VERIFIED", "IN_PROGRESS"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This incident is not available to your role."
            )

    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not allowed to access this incident."
        )


# =========================================================
# 1. CREATE INCIDENT
# =========================================================

@router.post(
    "/",
    response_model=IncidentResponse,
    status_code=status.HTTP_201_CREATED
)
def create_incident(
    incident_data: IncidentCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    # Only normal users can submit emergency reports.
    if current_user.role != "USER":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only USER accounts can submit incident reports."
        )

    # Verify that the selected disaster type exists and is active.
    disaster_type = db.query(
        models.DisasterTypes
    ).filter(
        models.DisasterTypes.id == incident_data.disaster_type_id,
        models.DisasterTypes.is_active == 1
    ).first()

    if not disaster_type:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invalid or inactive disaster type."
        )

    try:

        new_incident = models.Incidents(
            reported_by=current_user.id,
            disaster_type_id=incident_data.disaster_type_id,
            title=incident_data.title.strip(),
            description=incident_data.description,
            severity=incident_data.severity,
            status="REPORTED",
            latitude=incident_data.latitude,
            longitude=incident_data.longitude,
            location_description=incident_data.location_description,
            is_simulated=1
        )

        db.add(new_incident)
        db.flush()

        # Record initial status in history.
        initial_history = models.IncidentStatusHistory(
            incident_id=new_incident.id,
            changed_by=current_user.id,
            old_status=None,
            new_status="REPORTED",
            remarks="Initial incident report submitted."
        )

        db.add(initial_history)

        db.commit()
        db.refresh(new_incident)

        return build_incident_response(new_incident)

    except SQLAlchemyError:

        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to save the incident report."
        )


# =========================================================
# 2. LIST INCIDENTS
# =========================================================

@router.get(
    "/",
    response_model=List[IncidentResponse]
)
def list_incidents(
    status_filter: Optional[str] = Query(
        default=None,
        alias="status"
    ),
    severity_filter: Optional[str] = Query(
        default=None,
        alias="severity"
    ),
    disaster_type_id: Optional[int] = Query(
        default=None,
        gt=0
    ),
    skip: int = Query(default=0),
    limit: int = Query(default=20),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    validate_pagination(skip, limit)

    query = db.query(models.Incidents)

    # USER: Only view their own reports.
    if current_user.role == "USER":

        query = query.filter(
            models.Incidents.reported_by == current_user.id
        )

    # ADMIN: Can view all incidents.
    elif current_user.role == "ADMIN":
        pass

    # RESCUE_TEAM: Only verified or active incidents.
    elif current_user.role == "RESCUE_TEAM":

        query = query.filter(
            models.Incidents.status.in_([
                "VERIFIED",
                "IN_PROGRESS"
            ])
        )

    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not allowed to view incidents."
        )

    allowed_statuses = {
        "REPORTED",
        "UNDER_REVIEW",
        "VERIFIED",
        "IN_PROGRESS",
        "RESOLVED",
        "REJECTED"
    }

    if status_filter:

        status_value = status_filter.upper()

        if status_value not in allowed_statuses:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid incident status."
            )

        query = query.filter(
            models.Incidents.status == status_value
        )

    allowed_severities = {
        "LOW",
        "MEDIUM",
        "HIGH",
        "CRITICAL"
    }

    if severity_filter:

        severity_value = severity_filter.upper()

        if severity_value not in allowed_severities:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid incident severity."
            )

        query = query.filter(
            models.Incidents.severity == severity_value
        )

    if disaster_type_id is not None:

        query = query.filter(
            models.Incidents.disaster_type_id == disaster_type_id
        )

    incidents = (
        query
        .order_by(models.Incidents.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    return [
        build_incident_response(incident)
        for incident in incidents
    ]


# =========================================================
# 3. GET SINGLE INCIDENT
# =========================================================

@router.get(
    "/{incident_id}",
    response_model=IncidentResponse
)
def get_incident(
    incident_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    incident = db.query(
        models.Incidents
    ).filter(
        models.Incidents.id == incident_id
    ).first()

    if not incident:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Incident not found."
        )

    # USER can only view their own reports.
    if current_user.role == "USER":

        if incident.reported_by != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You cannot access another user's incident."
            )

    # ADMIN can view every incident.
    elif current_user.role == "ADMIN":
        pass

    # RESCUE_TEAM can only view verified or active incidents.
    elif current_user.role == "RESCUE_TEAM":

        if incident.status not in ["VERIFIED", "IN_PROGRESS"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This incident is not available to your role."
            )

    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not allowed to view this incident."
        )

    return build_incident_response(incident)


# =========================================================
# 4. VERIFY OR REJECT INCIDENT
# =========================================================

@router.patch(
    "/{incident_id}/verification",
    response_model=IncidentResponse
)
def verify_incident(
    incident_id: int,
    verification_data: IncidentVerificationRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    if current_user.role != "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only administrators can verify incidents."
        )

    incident = db.query(
        models.Incidents
    ).filter(
        models.Incidents.id == incident_id
    ).with_for_update().first()

    if not incident:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Incident not found."
        )

    if incident.status not in ["REPORTED", "UNDER_REVIEW"]:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "This incident has already been processed "
                "or is not awaiting verification."
            )
        )

    old_status = incident.status
    new_status = verification_data.decision
    remarks = verification_data.remarks.strip()

    if len(remarks) < 3:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please provide meaningful verification remarks."
        )

    try:

        incident.status = new_status

        history_record = models.IncidentStatusHistory(
            incident_id=incident.id,
            changed_by=current_user.id,
            old_status=old_status,
            new_status=new_status,
            remarks=remarks
        )

        db.add(history_record)

        update_record = models.IncidentUpdates(
            incident_id=incident.id,
            updated_by=current_user.id,
            message=(
                f"Incident {new_status.lower()}. "
                f"Admin remarks: {remarks}"
            ),
            status=new_status
        )

        db.add(update_record)

        db.commit()
        db.refresh(incident)

        return build_incident_response(incident)

    except SQLAlchemyError:

        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to process incident verification."
        )


# =========================================================
# 5. ADMIN INCIDENT MANAGEMENT
# =========================================================

@router.patch(
    "/{incident_id}/management",
    response_model=IncidentResponse
)
def update_incident_management(
    incident_id: int,
    update_data: IncidentManagementUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    if current_user.role != "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                "Only administrators can update "
                "incident management details."
            )
        )

    incident = db.query(
        models.Incidents
    ).filter(
        models.Incidents.id == incident_id
    ).with_for_update().first()

    if not incident:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Incident not found."
        )

    old_status = incident.status
    old_severity = incident.severity

    new_status = update_data.status
    new_severity = update_data.severity

    remarks = update_data.remarks.strip()

    if len(remarks) < 3:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please provide meaningful update remarks."
        )

    allowed_transitions = {
        "REPORTED": ["UNDER_REVIEW"],
        "VERIFIED": ["IN_PROGRESS"],
        "IN_PROGRESS": ["RESOLVED"]
    }

    if new_status is not None:

        if new_status not in allowed_transitions.get(old_status, []):

            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    f"Status transition from {old_status} "
                    f"to {new_status} is not permitted."
                )
            )

    if old_status in ["RESOLVED", "REJECTED"]:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Closed incidents cannot be modified."
        )

    changes = []

    try:

        if new_severity is not None:

            incident.severity = new_severity

            if old_severity != new_severity:

                changes.append(
                    f"Severity changed from {old_severity} "
                    f"to {new_severity}."
                )

        if new_status is not None:

            incident.status = new_status

            if old_status != new_status:

                changes.append(
                    f"Status changed from {old_status} "
                    f"to {new_status}."
                )

                history_record = models.IncidentStatusHistory(
                    incident_id=incident.id,
                    changed_by=current_user.id,
                    old_status=old_status,
                    new_status=new_status,
                    remarks=remarks
                )

                db.add(history_record)

        changes.append(f"Admin remarks: {remarks}")

        update_record = models.IncidentUpdates(
            incident_id=incident.id,
            updated_by=current_user.id,
            message=" ".join(changes),
            status=incident.status
        )

        db.add(update_record)

        db.commit()
        db.refresh(incident)

        return build_incident_response(incident)

    except SQLAlchemyError:

        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to update incident management details."
        )


# =========================================================
# 6. GET INCIDENT UPDATES
# =========================================================

@router.get(
    "/{incident_id}/updates",
    response_model=List[IncidentUpdateResponse]
)
def get_incident_updates(
    incident_id: int,
    skip: int = Query(default=0),
    limit: int = Query(default=20),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    validate_pagination(skip, limit)

    incident = db.query(
        models.Incidents
    ).filter(
        models.Incidents.id == incident_id
    ).first()

    if not incident:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Incident not found."
        )

    check_incident_history_access(incident, current_user)

    updates = (
        db.query(models.IncidentUpdates)
        .filter(
            models.IncidentUpdates.incident_id == incident_id
        )
        .order_by(models.IncidentUpdates.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    return updates


# =========================================================
# 7. GET INCIDENT STATUS HISTORY
# =========================================================

@router.get(
    "/{incident_id}/history",
    response_model=List[IncidentStatusHistoryResponse]
)
def get_incident_status_history(
    incident_id: int,
    skip: int = Query(default=0),
    limit: int = Query(default=20),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    validate_pagination(skip, limit)

    incident = db.query(
        models.Incidents
    ).filter(
        models.Incidents.id == incident_id
    ).first()

    if not incident:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Incident not found."
        )

    check_incident_history_access(incident, current_user)

    history = (
        db.query(models.IncidentStatusHistory)
        .filter(
            models.IncidentStatusHistory.incident_id == incident_id
        )
        .order_by(models.IncidentStatusHistory.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    return history
@router.post("/{incident_id}/media")
def upload_incident_media(
    incident_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    incident = db.query(models.Incidents).filter(
        models.Incidents.id == incident_id
    ).first()

    if not incident:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Incident not found."
        )

    # USER can upload only to their own incident.
    if current_user.role == "USER":
        if incident.reported_by != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Incident not found."
            )

    # Rescue team can upload only to eligible incidents.
    elif current_user.role == "RESCUE_TEAM":
        if incident.status not in ["VERIFIED", "IN_PROGRESS"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You cannot upload media for this incident."
            )

    elif current_user.role != "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to upload incident media."
        )

    original_name = Path(file.filename or "").name
    extension = Path(original_name).suffix.lower()

    if extension not in ALLOWED_FILE_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Only JPG, JPEG, PNG, WEBP and PDF files are allowed."
        )

    expected_content_type = ALLOWED_FILE_TYPES[extension]

    if file.content_type != expected_content_type:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="The uploaded file content type does not match its extension."
        )

    content = file.file.read(MAX_UPLOAD_SIZE + 1)

    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Empty files cannot be uploaded."
        )

    if len(content) > MAX_UPLOAD_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Maximum upload size is 5 MB."
        )

    if not validate_file_content(extension, content):
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Invalid or unsupported file content."
        )

    unique_filename = f"{uuid.uuid4().hex}{extension}"

    incident_directory = UPLOAD_ROOT / str(incident_id)
    incident_directory.mkdir(parents=True, exist_ok=True)

    destination = incident_directory / unique_filename

    relative_path = (
        Path("uploads") / "incidents" / str(incident_id) / unique_filename
    )

    try:
        destination.write_bytes(content)

        media_record = models.IncidentMedia(
            incident_id=incident_id,
            file_path=str(relative_path).replace("\\", "/"),
            file_type=expected_content_type
        )

        db.add(media_record)
        db.commit()
        db.refresh(media_record)

        return {
            "message": "Incident media uploaded successfully.",
            "id": media_record.id,
            "incident_id": media_record.incident_id,
            "file_type": media_record.file_type,
            "uploaded_at": media_record.uploaded_at
        }

    except Exception:
        db.rollback()

        if destination.exists():
            destination.unlink()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to save incident media."
        )
@router.get("/{incident_id}/media")
def get_incident_media(
    incident_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    incident = db.query(models.Incidents).filter(
        models.Incidents.id == incident_id
    ).first()

    if not incident:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Incident not found."
        )

    if current_user.role == "USER":
        if incident.reported_by != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Incident not found."
            )

    elif current_user.role == "RESCUE_TEAM":
        if incident.status not in ["VERIFIED", "IN_PROGRESS"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You cannot view media for this incident."
            )

    elif current_user.role != "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied."
        )

    media_records = db.query(
        models.IncidentMedia
    ).filter(
        models.IncidentMedia.incident_id == incident_id
    ).order_by(
        models.IncidentMedia.uploaded_at.desc(),
        models.IncidentMedia.id.desc()
    ).all()

    return [
        {
            "id": media.id,
            "incident_id": media.incident_id,
            "file_type": media.file_type,
            "uploaded_at": media.uploaded_at
        }
        for media in media_records
    ]
@router.get("/media/{media_id}/download")
def download_incident_media(
    media_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    media = db.query(models.IncidentMedia).filter(
        models.IncidentMedia.id == media_id
    ).first()

    if not media:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Media record not found."
        )

    incident = db.query(models.Incidents).filter(
        models.Incidents.id == media.incident_id
    ).first()

    if not incident:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Associated incident not found."
        )

    if current_user.role == "USER":
        if incident.reported_by != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Media not found."
            )

    elif current_user.role == "RESCUE_TEAM":
        if incident.status not in ["VERIFIED", "IN_PROGRESS"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You cannot download this media."
            )

    elif current_user.role != "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied."
        )

    file_path = (UPLOAD_ROOT.parent / media.file_path.replace(
        "uploads/", ""
    )).resolve()

    if not file_path.is_relative_to(UPLOAD_ROOT.resolve()):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file path."
        )

    if not file_path.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Stored file is missing."
        )

    return FileResponse(
        path=file_path,
        media_type=media.file_type,
        filename=file_path.name
    )
@router.delete("/media/{media_id}")
def delete_incident_media(
    media_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if current_user.role != "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only administrators can delete incident media."
        )

    media = db.query(models.IncidentMedia).filter(
        models.IncidentMedia.id == media_id
    ).first()

    if not media:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Media record not found."
        )

    file_path = (UPLOAD_ROOT.parent / media.file_path.replace(
        "uploads/", ""
    )).resolve()

    if not file_path.is_relative_to(UPLOAD_ROOT.resolve()):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file path."
        )

    try:
        if file_path.is_file():
            file_path.unlink()

        db.delete(media)
        db.commit()

        return {
            "message": "Incident media deleted successfully.",
            "media_id": media_id
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to delete incident media."
        )