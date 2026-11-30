
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from typing import Optional

from app.database import get_db
from app.dependencies import get_current_user, require_roles
from app import models

from datetime import datetime

from app.rescue_schemas import (
    RescueTeamCreate,
    RescueTeamUpdate,
    RescueTeamResponse,
    TeamMemberCreate,
    TeamMemberResponse,
    MissionCreate,
    MissionStatusUpdate,
    MissionResponse,
    MissionUpdateResponse,
    ResourceCreate,
    ResourceUpdate,
    ResourceResponse,
    ResourceAllocationCreate,
    ResourceAllocationResponse,
    ShelterCreate,
    ShelterUpdate,
    ShelterResponse,
    ShelterCapacityUpdate,
    ShelterUpdateResponse,
    TeamLocationCreate,
    TeamLocationResponse,
    
)


router = APIRouter(
    prefix="/rescue",
    tags=["Rescue Management"]
)


# =========================================================
# COMMON HELPERS
# =========================================================

def get_team_or_404(db: Session, team_id: int):
    team = db.query(models.RescueTeams).filter(
        models.RescueTeams.id == team_id
    ).first()

    if not team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Rescue team not found."
        )

    return team


def team_has_active_mission(db: Session, team_id: int) -> bool:
    active_mission = db.query(models.RescueMissions.id).filter(
        models.RescueMissions.team_id == team_id,
        models.RescueMissions.status.in_([
            "ASSIGNED",
            "ACCEPTED",
            "IN_PROGRESS"
        ])
    ).first()

    return active_mission is not None


# =========================================================
# 1. CREATE RESCUE TEAM - ADMIN
# =========================================================

@router.post(
    "/teams",
    response_model=RescueTeamResponse,
    status_code=status.HTTP_201_CREATED
)
def create_rescue_team(
    team_data: RescueTeamCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    team_name = team_data.name.strip()

    if not team_name:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Team name cannot be empty."
        )

    team_code = (
        team_data.team_code.strip()
        if team_data.team_code
        else None
    )

    try:
        new_team = models.RescueTeams(
            name=team_name,
            team_code=team_code,
            specialization=(
                team_data.specialization.strip()
                if team_data.specialization
                else None
            ),
            status="AVAILABLE",
            created_by=current_user.id
        )

        db.add(new_team)
        db.commit()
        db.refresh(new_team)

        return new_team

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A team with this team code already exists."
        )

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to create rescue team."
        )


# =========================================================
# 2. LIST ALL RESCUE TEAMS - ADMIN
# =========================================================

@router.get(
    "/teams",
    response_model=list[RescueTeamResponse]
)
def list_rescue_teams(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    return (
        db.query(models.RescueTeams)
        .order_by(models.RescueTeams.created_at.desc())
        .all()
    )


# =========================================================
# 3. GET ONE RESCUE TEAM - ADMIN
# =========================================================

@router.get(
    "/teams/{team_id}",
    response_model=RescueTeamResponse
)
def get_rescue_team(
    team_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    return get_team_or_404(db, team_id)


# =========================================================
# 4. UPDATE RESCUE TEAM - ADMIN
# =========================================================

@router.patch(
    "/teams/{team_id}",
    response_model=RescueTeamResponse
)
def update_rescue_team(
    team_id: int,
    team_data: RescueTeamUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    team = (
        db.query(models.RescueTeams)
        .filter(models.RescueTeams.id == team_id)
        .with_for_update()
        .first()
    )

    if not team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Rescue team not found."
        )

    changes = team_data.model_dump(exclude_unset=True)

    # Prevent blank team names and codes.
    if "name" in changes and changes["name"] is not None:
        changes["name"] = changes["name"].strip()

        if not changes["name"]:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Team name cannot be empty."
            )

    if "team_code" in changes and changes["team_code"] is not None:
        changes["team_code"] = changes["team_code"].strip() or None

    if (
        "specialization" in changes
        and changes["specialization"] is not None
    ):
        changes["specialization"] = (
            changes["specialization"].strip() or None
        )

    new_status = changes.get("status")

    if new_status in ["AVAILABLE", "OFFLINE"]:
        if team_has_active_mission(db, team_id):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    "This team has an active mission. "
                    "Complete or cancel the mission before changing "
                    "the team to AVAILABLE or OFFLINE."
                )
            )

    if new_status == "DEPLOYED":
        if not team_has_active_mission(db, team_id):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    "A team can be marked DEPLOYED only when "
                    "it has an active mission."
                )
            )

    try:
        for field, value in changes.items():
            setattr(team, field, value)

        db.commit()
        db.refresh(team)

        return team

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The team code is already being used."
        )

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to update rescue team."
        )


# =========================================================
# 5. ADD RESCUE TEAM MEMBER - ADMIN
# =========================================================

@router.post(
    "/teams/{team_id}/members",
    response_model=TeamMemberResponse,
    status_code=status.HTTP_201_CREATED
)
def add_team_member(
    team_id: int,
    member_data: TeamMemberCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    team = get_team_or_404(db, team_id)

    if team.status == "OFFLINE":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Members cannot be added to an offline team."
        )

    user = db.query(models.Users).filter(
        models.Users.id == member_data.user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User account not found."
        )

    if user.role != "RESCUE_TEAM":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only RESCUE_TEAM accounts can join a rescue team."
        )

    if user.status != "ACTIVE":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only active rescue-team users can be assigned."
        )

    existing_membership = db.query(
        models.TeamMembers
    ).filter(
        models.TeamMembers.user_id == user.id
    ).first()

    if existing_membership:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This rescue-team user already belongs to a team."
        )

    try:
        new_member = models.TeamMembers(
            team_id=team_id,
            user_id=user.id,
            designation=(
                member_data.designation.strip()
                if member_data.designation
                else None
            )
        )

        db.add(new_member)
        db.commit()
        db.refresh(new_member)

        return new_member

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This user is already a member of this team."
        )

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to add rescue-team member."
        )


# =========================================================
# 6. LIST TEAM MEMBERS - ADMIN
# =========================================================

@router.get(
    "/teams/{team_id}/members",
    response_model=list[TeamMemberResponse]
)
def list_team_members(
    team_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    get_team_or_404(db, team_id)

    return (
        db.query(models.TeamMembers)
        .filter(models.TeamMembers.team_id == team_id)
        .order_by(models.TeamMembers.joined_at.desc())
        .all()
    )


# =========================================================
# 7. REMOVE TEAM MEMBER - ADMIN
# =========================================================

@router.delete("/teams/{team_id}/members/{user_id}")
def remove_team_member(
    team_id: int,
    user_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    get_team_or_404(db, team_id)

    member = db.query(models.TeamMembers).filter(
        models.TeamMembers.team_id == team_id,
        models.TeamMembers.user_id == user_id
    ).first()

    if not member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team member not found."
        )

    try:
        db.delete(member)
        db.commit()

        return {
            "message": "Team member removed successfully.",
            "team_id": team_id,
            "user_id": user_id
        }

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to remove team member."
        )


# =========================================================
# 8. GET MY TEAM - RESCUE TEAM USER
# =========================================================

@router.get(
    "/my-team",
    response_model=Optional[RescueTeamResponse]
)
def get_my_rescue_team(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("RESCUE_TEAM"))
):
    membership = db.query(models.TeamMembers).filter(
        models.TeamMembers.user_id == current_user.id
    ).first()

    if not membership:
        return None

    team = db.query(models.RescueTeams).filter(
        models.RescueTeams.id == membership.team_id
    ).first()

    return team

# =========================================================
# 8.1 UPDATE MY TEAM LOCATION - RESCUE TEAM USER
# =========================================================

@router.post(
    "/teams/me/location",
    response_model=TeamLocationResponse,
    status_code=status.HTTP_201_CREATED
)
def update_my_team_location(
    location_data: TeamLocationCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("RESCUE_TEAM"))
):
    # Find the team assigned to the logged-in rescue user
    membership = db.query(models.TeamMembers).filter(
        models.TeamMembers.user_id == current_user.id
    ).first()

    if not membership:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No rescue team is assigned to this account."
        )

    try:
        location_update = models.TeamLocationUpdates(
            team_id=membership.team_id,
            latitude=location_data.latitude,
            longitude=location_data.longitude,
            updated_by=current_user.id,
            is_simulated=True
        )

        db.add(location_update)
        db.commit()
        db.refresh(location_update)

        return location_update

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to update rescue team location."
        )

# =========================================================
# 8.2 GET LATEST TEAM LOCATION - ADMIN
# =========================================================

@router.get(
    "/teams/{team_id}/location/latest",
    response_model=Optional[TeamLocationResponse]
)
def get_latest_team_location(
    team_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    # Check whether the rescue team exists
    get_team_or_404(db, team_id)

    # Retrieve the latest recorded simulated location
    location = db.query(models.TeamLocationUpdates).filter(
        models.TeamLocationUpdates.team_id == team_id
    ).order_by(
        models.TeamLocationUpdates.recorded_at.desc(),
        models.TeamLocationUpdates.id.desc()
    ).first()

    return location

# =========================================================
# 8.3 GET TEAM LOCATION HISTORY - ADMIN
# =========================================================

@router.get(
    "/teams/{team_id}/location/history",
    response_model=list[TeamLocationResponse]
)
def get_team_location_history(
    team_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    # Check whether the rescue team exists
    get_team_or_404(db, team_id)

    # Retrieve all recorded locations, newest first
    locations = db.query(models.TeamLocationUpdates).filter(
        models.TeamLocationUpdates.team_id == team_id
    ).order_by(
        models.TeamLocationUpdates.recorded_at.desc(),
        models.TeamLocationUpdates.id.desc()
    ).all()

    return locations

# =========================================================
# 9. MISSION MANAGEMENT
# =========================================================

def get_mission_or_404(db: Session, mission_id: int):
    mission = db.query(models.RescueMissions).filter(
        models.RescueMissions.id == mission_id
    ).first()

    if not mission:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Rescue mission not found."
        )

    return mission


def mission_has_active_status(db: Session, team_id: int) -> bool:
    active_mission = db.query(models.RescueMissions.id).filter(
        models.RescueMissions.team_id == team_id,
        models.RescueMissions.status.in_([
            "ASSIGNED",
            "ACCEPTED",
            "IN_PROGRESS"
        ])
    ).first()

    return active_mission is not None


# =========================================================
# 9.1 CREATE MISSION - ADMIN
# =========================================================

@router.post(
    "/missions",
    response_model=MissionResponse,
    status_code=status.HTTP_201_CREATED
)
def create_mission(
    mission_data: MissionCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    incident = db.query(models.Incidents).filter(
        models.Incidents.id == mission_data.incident_id
    ).first()

    if not incident:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Incident not found."
        )

    if incident.status not in ["VERIFIED", "IN_PROGRESS"]:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "Missions can only be created for VERIFIED "
                "or IN_PROGRESS incidents."
            )
        )

    team = db.query(models.RescueTeams).filter(
        models.RescueTeams.id == mission_data.team_id
    ).with_for_update().first()

    if not team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Rescue team not found."
        )

    if team.status != "AVAILABLE":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only AVAILABLE rescue teams can be assigned."
        )

    if mission_has_active_status(db, team.id):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This rescue team already has an active mission."
        )

    existing_mission = db.query(
        models.RescueMissions.id
    ).filter(
        models.RescueMissions.incident_id == mission_data.incident_id,
        models.RescueMissions.status.in_([
            "ASSIGNED",
            "ACCEPTED",
            "IN_PROGRESS"
        ])
    ).first()

    if existing_mission:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This incident already has an active rescue mission."
        )

    try:
        new_mission = models.RescueMissions(
            incident_id=mission_data.incident_id,
            team_id=mission_data.team_id,
            assigned_by=current_user.id,
            title=mission_data.title.strip(),
            instructions=mission_data.instructions,
            priority=mission_data.priority,
            status="ASSIGNED",
            assigned_at=datetime.utcnow()
        )

        db.add(new_mission)
        db.flush()

        team.status = "DEPLOYED"

        mission_update = models.MissionUpdates(
            mission_id=new_mission.id,
            updated_by=current_user.id,
            status="ASSIGNED",
            message="Mission created and rescue team assigned."
        )

        db.add(mission_update)
        db.commit()
        db.refresh(new_mission)

        return new_mission

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to create rescue mission."
        )


# =========================================================
# 9.2 LIST ALL MISSIONS - ADMIN
# =========================================================

@router.get(
    "/missions",
    response_model=list[MissionResponse]
)
def list_missions(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    return (
        db.query(models.RescueMissions)
        .order_by(models.RescueMissions.created_at.desc())
        .all()
    )

# =========================================================
# 9.2.1 LIST MY TEAM MISSIONS - RESCUE TEAM USER
# =========================================================

@router.get(
    "/missions/my-team",
    response_model=list[MissionResponse]
)
def list_my_team_missions(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("RESCUE_TEAM"))
):
    membership = db.query(models.TeamMembers).filter(
        models.TeamMembers.user_id == current_user.id
    ).first()

    if not membership:
        return []

    return (
        db.query(models.RescueMissions)
        .filter(
            models.RescueMissions.team_id == membership.team_id
        )
        .order_by(models.RescueMissions.created_at.desc())
        .all()
    )
    
# =========================================================
# 9.3 GET ONE MISSION - ADMIN
# =========================================================

@router.get(
    "/missions/{mission_id}",
    response_model=MissionResponse
)
def get_mission(
    mission_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    return get_mission_or_404(db, mission_id)


# =========================================================
# 9.4 UPDATE MISSION STATUS
# =========================================================

@router.patch(
    "/missions/{mission_id}/status",
    response_model=MissionResponse
)
def update_mission_status(
    mission_id: int,
    status_data: MissionStatusUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN", "RESCUE_TEAM"))
):
    mission = db.query(models.RescueMissions).filter(
        models.RescueMissions.id == mission_id
    ).with_for_update().first()

    if not mission:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Rescue mission not found."
        )

    # Rescue-team users can only update missions assigned to their team.
    if current_user.role == "RESCUE_TEAM":
        membership = db.query(models.TeamMembers).filter(
            models.TeamMembers.user_id == current_user.id,
            models.TeamMembers.team_id == mission.team_id
        ).first()

        if not membership:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not a member of the assigned rescue team."
            )

    current_status = mission.status
    new_status = status_data.status

    allowed_transitions = {
        "ASSIGNED": ["ACCEPTED", "CANCELLED"],
        "ACCEPTED": ["IN_PROGRESS", "CANCELLED"],
        "IN_PROGRESS": ["COMPLETED", "CANCELLED"]
    }

    if new_status not in allowed_transitions.get(current_status, []):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Invalid mission status transition: "
                f"{current_status} to {new_status}."
            )
        )

    try:
        mission.status = new_status

        if new_status == "COMPLETED":
            mission.completed_at = datetime.utcnow()

        if new_status == "CANCELLED":
            mission.completed_at = None

        if new_status in ["COMPLETED", "CANCELLED"]:
            if mission.team_id is not None:
                team = db.query(models.RescueTeams).filter(
                    models.RescueTeams.id == mission.team_id
                ).with_for_update().first()

                if team and not any(
                    db.query(models.RescueMissions.id).filter(
                        models.RescueMissions.team_id == team.id,
                        models.RescueMissions.id != mission.id,
                        models.RescueMissions.status.in_([
                            "ASSIGNED",
                            "ACCEPTED",
                            "IN_PROGRESS"
                        ])
                    ).all()
                ):
                    team.status = "AVAILABLE"

        mission_update = models.MissionUpdates(
            mission_id=mission.id,
            updated_by=current_user.id,
            status=new_status,
            message=(
                status_data.message.strip()
                if status_data.message
                else f"Mission status changed to {new_status}."
            )
        )

        db.add(mission_update)
        db.commit()
        db.refresh(mission)

        return mission

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to update mission status."
        )


# =========================================================
# 9.5 GET MISSION UPDATE HISTORY - ADMIN
# =========================================================

@router.get(
    "/missions/{mission_id}/updates",
    response_model=list[MissionUpdateResponse]
)
def get_mission_updates(
    mission_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    get_mission_or_404(db, mission_id)

    return (
        db.query(models.MissionUpdates)
        .filter(models.MissionUpdates.mission_id == mission_id)
        .order_by(models.MissionUpdates.created_at.asc())
        .all()
    )


# =========================================================
# 10. RESOURCE MANAGEMENT
# =========================================================

def get_resource_or_404(db: Session, resource_id: int):
    resource = db.query(models.Resources).filter(
        models.Resources.id == resource_id
    ).first()

    if not resource:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resource not found."
        )

    return resource


def calculate_resource_status(quantity_total: int, quantity_available: int):
    if quantity_available <= 0:
        return "UNAVAILABLE"

    if quantity_available < quantity_total:
        return "LIMITED"

    return "AVAILABLE"


# =========================================================
# 10.1 CREATE RESOURCE - ADMIN
# =========================================================

@router.post(
    "/resources",
    response_model=ResourceResponse,
    status_code=status.HTTP_201_CREATED
)
def create_resource(
    resource_data: ResourceCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    try:
        quantity_available = (
            resource_data.quantity_available
            if resource_data.quantity_available is not None
            else resource_data.quantity_total
        )

        new_resource = models.Resources(
            name=resource_data.name.strip(),
            resource_type=resource_data.resource_type.strip(),
            quantity_total=resource_data.quantity_total,
            quantity_available=quantity_available,
            unit=resource_data.unit.strip() if resource_data.unit else None,
            location=(
                resource_data.location.strip()
                if resource_data.location
                else None
            ),
            status=calculate_resource_status(
                resource_data.quantity_total,
                quantity_available
            )
        )

        db.add(new_resource)
        db.commit()
        db.refresh(new_resource)

        return new_resource

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Unable to create resource because of a database conflict."
        )

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to create resource."
        )


# =========================================================
# 10.2 LIST RESOURCES - ADMIN
# =========================================================

@router.get(
    "/resources",
    response_model=list[ResourceResponse]
)
def list_resources(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    return (
        db.query(models.Resources)
        .order_by(models.Resources.id.desc())
        .all()
    )


# =========================================================
# 10.3 GET ONE RESOURCE - ADMIN
# =========================================================

@router.get(
    "/resources/{resource_id}",
    response_model=ResourceResponse
)
def get_resource(
    resource_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    return get_resource_or_404(db, resource_id)


# =========================================================
# 10.4 UPDATE RESOURCE - ADMIN
# =========================================================

@router.patch(
    "/resources/{resource_id}",
    response_model=ResourceResponse
)
def update_resource(
    resource_id: int,
    resource_data: ResourceUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    resource = (
        db.query(models.Resources)
        .filter(models.Resources.id == resource_id)
        .with_for_update()
        .first()
    )

    if not resource:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resource not found."
        )

    changes = resource_data.model_dump(exclude_unset=True)

    new_total = changes.get("quantity_total", resource.quantity_total)
    new_available = changes.get(
        "quantity_available",
        resource.quantity_available
    )

    if new_total is None:
        new_total = 0

    if new_available is None:
        new_available = 0

    if new_available > new_total:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Available quantity cannot exceed total quantity."
        )

    # Do not reduce total stock below quantities already allocated.
    allocated_quantity = db.query(
        models.ResourceAllocations.quantity
    ).filter(
        models.ResourceAllocations.resource_id == resource_id,
        models.ResourceAllocations.returned_at.is_(None)
    ).all()

    currently_allocated = sum(
        row[0] for row in allocated_quantity
    )

    if new_total - new_available < 0:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Invalid resource quantities."
        )

    if new_total - new_available < currently_allocated:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "Total quantity cannot be reduced below the "
                "currently allocated quantity."
            )
        )

    try:
        for field, value in changes.items():
            if isinstance(value, str):
                value = value.strip() or None
            setattr(resource, field, value)

        resource.status = calculate_resource_status(
            new_total,
            new_available
        )

        db.commit()
        db.refresh(resource)

        return resource

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to update resource."
        )


# =========================================================
# 11. RESOURCE ALLOCATION MANAGEMENT
# =========================================================

def get_allocation_or_404(db: Session, allocation_id: int):
    allocation = db.query(
        models.ResourceAllocations
    ).filter(
        models.ResourceAllocations.id == allocation_id
    ).with_for_update().first()

    if not allocation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resource allocation not found."
        )

    return allocation


# =========================================================
# 11.1 ALLOCATE RESOURCE TO A MISSION - ADMIN
# =========================================================

@router.post(
    "/missions/{mission_id}/resources",
    response_model=ResourceAllocationResponse,
    status_code=status.HTTP_201_CREATED
)
def allocate_resource_to_mission(
    mission_id: int,
    allocation_data: ResourceAllocationCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    mission = db.query(models.RescueMissions).filter(
        models.RescueMissions.id == mission_id
    ).first()

    if not mission:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Rescue mission not found."
        )

    if mission.status not in ["ASSIGNED", "ACCEPTED", "IN_PROGRESS"]:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Resources can only be allocated to active missions."
        )

    try:
        resource = db.query(models.Resources).filter(
            models.Resources.id == allocation_data.resource_id
        ).with_for_update().first()

        if not resource:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Resource not found."
            )

        available_quantity = resource.quantity_available or 0
        total_quantity = resource.quantity_total or 0

        if allocation_data.quantity > available_quantity:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    f"Insufficient resource quantity. "
                    f"Available: {available_quantity}, "
                    f"Requested: {allocation_data.quantity}."
                )
            )

        if resource.status == "UNAVAILABLE":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This resource is currently unavailable."
            )

        resource.quantity_available = (
            available_quantity - allocation_data.quantity
        )

        resource.status = calculate_resource_status(
            total_quantity,
            resource.quantity_available
        )

        new_allocation = models.ResourceAllocations(
            mission_id=mission_id,
            resource_id=resource.id,
            quantity=allocation_data.quantity
        )

        db.add(new_allocation)
        db.commit()
        db.refresh(new_allocation)

        return new_allocation

    except HTTPException:
        db.rollback()
        raise

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Resource allocation conflicts with database constraints."
        )

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to allocate resource."
        )


# =========================================================
# 11.2 VIEW MISSION RESOURCE ALLOCATIONS - ADMIN
# =========================================================

@router.get(
    "/missions/{mission_id}/resources",
    response_model=list[ResourceAllocationResponse]
)
def get_mission_resource_allocations(
    mission_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    get_mission_or_404(db, mission_id)

    return (
        db.query(models.ResourceAllocations)
        .filter(
            models.ResourceAllocations.mission_id == mission_id
        )
        .order_by(
            models.ResourceAllocations.allocated_at.desc()
        )
        .all()
    )


# =========================================================
# 11.3 RETURN ALLOCATED RESOURCE - ADMIN
# =========================================================

@router.patch(
    "/resources/allocations/{allocation_id}/return",
    response_model=ResourceAllocationResponse
)
def return_allocated_resource(
    allocation_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    allocation = get_allocation_or_404(db, allocation_id)

    if allocation.returned_at is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This resource allocation has already been returned."
        )

    try:
        resource = db.query(models.Resources).filter(
            models.Resources.id == allocation.resource_id
        ).with_for_update().first()

        if not resource:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Associated resource not found."
            )

        total_quantity = resource.quantity_total or 0
        available_quantity = resource.quantity_available or 0

        returned_quantity = allocation.quantity

        new_available_quantity = (
            available_quantity + returned_quantity
        )

        if new_available_quantity > total_quantity:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    "Returning this allocation would exceed "
                    "the resource's total quantity."
                )
            )

        resource.quantity_available = new_available_quantity

        resource.status = calculate_resource_status(
            total_quantity,
            new_available_quantity
        )

        allocation.returned_at = datetime.utcnow()

        db.commit()
        db.refresh(allocation)

        return allocation

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to return allocated resource."
        )

# =========================================================
# 12. SHELTER MANAGEMENT
# =========================================================

def get_shelter_or_404(db: Session, shelter_id: int):
    shelter = db.query(models.Shelters).filter(
        models.Shelters.id == shelter_id
    ).first()

    if not shelter:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Shelter not found."
        )

    return shelter
# =========================================================
# 12.1 CREATE SHELTER - ADMIN
# =========================================================

@router.post(
    "/shelters",
    response_model=ShelterResponse,
    status_code=status.HTTP_201_CREATED
)
def create_shelter(
    shelter_data: ShelterCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    try:
        capacity = shelter_data.capacity

        available_capacity = (
            shelter_data.available_capacity
            if shelter_data.available_capacity is not None
            else (0 if shelter_data.status == "FULL" else capacity)
        )

        new_shelter = models.Shelters(
            name=shelter_data.name.strip(),
            address=(
                shelter_data.address.strip()
                if shelter_data.address
                else None
            ),
            latitude=shelter_data.latitude,
            longitude=shelter_data.longitude,
            capacity=capacity,
            available_capacity=available_capacity,
            contact_phone=(
                shelter_data.contact_phone.strip()
                if shelter_data.contact_phone
                else None
            ),
            status=shelter_data.status,
            is_simulated=True
        )

        db.add(new_shelter)
        db.commit()
        db.refresh(new_shelter)

        return new_shelter

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Unable to create shelter because of a database conflict."
        )

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to create shelter."
        )
# =========================================================
# 12.2 LIST ALL SHELTERS - ADMIN
# =========================================================

@router.get(
    "/shelters",
    response_model=list[ShelterResponse]
)
def list_shelters(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    return (
        db.query(models.Shelters)
        .order_by(models.Shelters.created_at.desc())
        .all()
    )
# =========================================================
# 12.3 GET ONE SHELTER - ADMIN
# =========================================================

@router.get(
    "/shelters/{shelter_id}",
    response_model=ShelterResponse
)
def get_shelter(
    shelter_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    return get_shelter_or_404(db, shelter_id)
# =========================================================
# 12.4 UPDATE SHELTER - ADMIN
# =========================================================

@router.patch(
    "/shelters/{shelter_id}",
    response_model=ShelterResponse
)
def update_shelter(
    shelter_id: int,
    shelter_data: ShelterUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    shelter = (
        db.query(models.Shelters)
        .filter(models.Shelters.id == shelter_id)
        .with_for_update()
        .first()
    )

    if not shelter:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Shelter not found."
        )

    changes = shelter_data.model_dump(exclude_unset=True)

    if not changes:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="At least one field must be provided."
        )

    # Calculate the resulting capacity values before updating.
    new_capacity = changes.get("capacity", shelter.capacity)
    new_available_capacity = changes.get(
        "available_capacity",
        shelter.available_capacity
    )
    new_status = changes.get("status", shelter.status)

    if new_available_capacity > new_capacity:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Available capacity cannot exceed total capacity."
        )

    if new_status == "FULL" and new_available_capacity != 0:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="A FULL shelter must have zero available capacity."
        )

    try:
        for field, value in changes.items():
            if isinstance(value, str):
                value = value.strip() or None

            setattr(shelter, field, value)

        db.commit()
        db.refresh(shelter)

        return shelter

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to update shelter."
        )



# =========================================================
# 13. SHELTER CAPACITY MANAGEMENT
# =========================================================

@router.patch(
    "/shelters/{shelter_id}/capacity",
    response_model=ShelterResponse
)
def update_shelter_capacity(
    shelter_id: int,
    capacity_data: ShelterCapacityUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    # Find and lock the shelter.
    shelter = (
        db.query(models.Shelters)
        .filter(models.Shelters.id == shelter_id)
        .with_for_update()
        .first()
    )

    if not shelter:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Shelter not found."
        )

    new_available_capacity = capacity_data.available_capacity
    new_status = capacity_data.status

    # Available capacity cannot exceed total capacity.
    if new_available_capacity > shelter.capacity:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Available capacity cannot exceed total capacity."
        )

    # Zero available capacity cannot have OPEN status.
    if new_available_capacity == 0 and new_status == "OPEN":
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="A shelter with zero available capacity must be FULL or CLOSED."
        )

    # Positive available capacity cannot have FULL status.
    if new_available_capacity > 0 and new_status == "FULL":
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="A FULL shelter must have zero available capacity."
        )

    try:
        # Update the shelter.
        shelter.available_capacity = new_available_capacity
        shelter.status = new_status

        # Create a history record.
        history_record = models.ShelterUpdates(
            shelter_id=shelter.id,
            updated_by=current_user.id,
            available_capacity=new_available_capacity,
            status=new_status,
            remarks=capacity_data.remarks
        )

        # Save shelter and history together.
        db.add(history_record)
        db.commit()

        db.refresh(shelter)

        return shelter

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to update shelter capacity and history."
        )

# =========================================================
# 14. SHELTER UPDATE HISTORY
# =========================================================

@router.get(
    "/shelters/{shelter_id}/updates",
    response_model=list[ShelterUpdateResponse]
)
def get_shelter_update_history(
    shelter_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN"))
):
    # Verify that the shelter exists.
    get_shelter_or_404(db, shelter_id)

    # Retrieve all history records for this shelter.
    history_records = (
        db.query(models.ShelterUpdates)
        .filter(
            models.ShelterUpdates.shelter_id == shelter_id
        )
        .order_by(
            models.ShelterUpdates.created_at.desc()
        )
        .all()
    )

    return history_records
