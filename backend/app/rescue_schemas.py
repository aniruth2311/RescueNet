
from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator


# =========================================================
# COMMON RESPONSE CONFIGURATION
# =========================================================

class ORMResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# =========================================================
# 1. RESCUE TEAM SCHEMAS
# =========================================================

class RescueTeamCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    team_code: Optional[str] = Field(default=None, max_length=50)
    specialization: Optional[str] = Field(default=None, max_length=120)


class RescueTeamUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    team_code: Optional[str] = Field(default=None, max_length=50)
    specialization: Optional[str] = Field(default=None, max_length=120)
    status: Optional[Literal["AVAILABLE", "DEPLOYED", "OFFLINE"]] = None

    @model_validator(mode="after")
    def validate_fields(self):
        if all(
            value is None
            for value in [
                self.name,
                self.team_code,
                self.specialization,
                self.status
            ]
        ):
            raise ValueError("At least one field must be provided.")
        return self


class RescueTeamResponse(ORMResponse):
    id: int
    name: str
    team_code: Optional[str] = None
    specialization: Optional[str] = None
    status: Optional[str] = None
    created_by: Optional[int] = None
    created_at: Optional[datetime] = None


# =========================================================
# 2. TEAM MEMBER SCHEMAS
# =========================================================

class TeamMemberCreate(BaseModel):
    user_id: int = Field(gt=0)
    designation: Optional[str] = Field(default=None, max_length=100)


class TeamMemberResponse(ORMResponse):
    id: int
    team_id: int
    user_id: int
    designation: Optional[str] = None
    joined_at: Optional[datetime] = None


# =========================================================
# 3. RESCUE MISSION SCHEMAS
# =========================================================

class MissionCreate(BaseModel):
    incident_id: int = Field(gt=0)
    team_id: int = Field(gt=0)
    title: str = Field(min_length=3, max_length=200)
    instructions: Optional[str] = None
    priority: Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"] = "MEDIUM"


class MissionStatusUpdate(BaseModel):
    status: Literal[
        "ACCEPTED",
        "IN_PROGRESS",
        "COMPLETED",
        "CANCELLED"
    ]
    message: Optional[str] = Field(default=None, max_length=2000)


class MissionResponse(ORMResponse):
    id: int
    incident_id: int
    team_id: Optional[int] = None
    assigned_by: Optional[int] = None
    title: str
    instructions: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    assigned_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: Optional[datetime] = None


class MissionUpdateResponse(ORMResponse):
    id: int
    mission_id: int
    updated_by: Optional[int] = None
    status: Optional[str] = None
    message: Optional[str] = None
    created_at: Optional[datetime] = None


# =========================================================
# 4. RESOURCE SCHEMAS
# =========================================================

class ResourceCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    resource_type: str = Field(min_length=2, max_length=100)
    quantity_total: int = Field(ge=0)
    quantity_available: Optional[int] = Field(default=None, ge=0)
    unit: Optional[str] = Field(default=None, max_length=30)
    location: Optional[str] = Field(default=None, max_length=255)

    @model_validator(mode="after")
    def validate_quantities(self):
        if (
            self.quantity_available is not None
            and self.quantity_available > self.quantity_total
        ):
            raise ValueError(
                "Available quantity cannot exceed total quantity."
            )
        return self


class ResourceUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    resource_type: Optional[str] = Field(default=None, min_length=2, max_length=100)
    quantity_total: Optional[int] = Field(default=None, ge=0)
    quantity_available: Optional[int] = Field(default=None, ge=0)
    unit: Optional[str] = Field(default=None, max_length=30)
    location: Optional[str] = Field(default=None, max_length=255)

    @model_validator(mode="after")
    def validate_fields(self):
        if all(
            value is None
            for value in [
                self.name,
                self.resource_type,
                self.quantity_total,
                self.quantity_available,
                self.unit,
                self.location
            ]
        ):
            raise ValueError("At least one field must be provided.")

        if (
            self.quantity_total is not None
            and self.quantity_available is not None
            and self.quantity_available > self.quantity_total
        ):
            raise ValueError(
                "Available quantity cannot exceed total quantity."
            )

        return self


class ResourceResponse(ORMResponse):
    id: int
    name: str
    resource_type: str
    quantity_total: Optional[int] = None
    quantity_available: Optional[int] = None
    unit: Optional[str] = None
    location: Optional[str] = None
    status: Optional[str] = None
    updated_at: Optional[datetime] = None


class ResourceAllocationCreate(BaseModel):
    resource_id: int = Field(gt=0)
    quantity: int = Field(gt=0)


class ResourceAllocationResponse(ORMResponse):
    id: int
    mission_id: int
    resource_id: int
    quantity: int
    allocated_at: Optional[datetime] = None
    returned_at: Optional[datetime] = None


# =========================================================
# 5. SHELTER SCHEMAS
# =========================================================

class ShelterCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    address: Optional[str] = Field(default=None, max_length=255)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    capacity: int = Field(ge=0)
    available_capacity: Optional[int] = Field(default=None, ge=0)
    contact_phone: Optional[str] = Field(default=None, max_length=20)
    status: Literal["OPEN", "FULL", "CLOSED"] = "OPEN"
    is_simulated: bool = True

    @model_validator(mode="after")
    def validate_capacity(self):
        if (
            self.available_capacity is not None
            and self.available_capacity > self.capacity
        ):
            raise ValueError(
                "Available capacity cannot exceed total capacity."
            )

        if (
            self.status == "FULL"
            and self.available_capacity not in (None, 0)
        ):
            raise ValueError(
                "A FULL shelter must have zero available capacity."
            )

        return self


class ShelterUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    address: Optional[str] = Field(default=None, max_length=255)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    capacity: Optional[int] = Field(default=None, ge=0)
    available_capacity: Optional[int] = Field(default=None, ge=0)
    contact_phone: Optional[str] = Field(default=None, max_length=20)
    status: Optional[Literal["OPEN", "FULL", "CLOSED"]] = None

    @model_validator(mode="after")
    def validate_fields(self):
        if not self.model_fields_set:
            raise ValueError("At least one field must be provided.")

        if (
            self.capacity is not None
            and self.available_capacity is not None
            and self.available_capacity > self.capacity
        ):
            raise ValueError(
                "Available capacity cannot exceed total capacity."
            )

        if (
            self.status == "FULL"
            and self.available_capacity not in (None, 0)
        ):
            raise ValueError(
                "A FULL shelter must have zero available capacity."
            )

        return self


class ShelterResponse(ORMResponse):
    id: int
    name: str
    address: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    capacity: int
    available_capacity: int
    contact_phone: Optional[str] = None
    status: Optional[str] = None
    is_simulated: Optional[bool] = None
    created_at: Optional[datetime] = None


# =========================================================
# 6. SHELTER CAPACITY UPDATE SCHEMAS
# =========================================================

class ShelterCapacityUpdate(BaseModel):
    available_capacity: int = Field(ge=0)
    status: Literal["OPEN", "FULL", "CLOSED"]
    remarks: Optional[str] = None

    @model_validator(mode="after")
    def validate_status(self):
        if (
            self.status == "FULL"
            and self.available_capacity != 0
        ):
            raise ValueError(
                "A FULL shelter must have zero available capacity."
            )
        return self


# =========================================================
# 7. SHELTER UPDATE HISTORY RESPONSE
# =========================================================

class ShelterUpdateResponse(ORMResponse):
    id: int
    shelter_id: int
    updated_by: Optional[int] = None
    available_capacity: int
    status: Optional[str] = None
    remarks: Optional[str] = None
    created_at: Optional[datetime] = None

# ==========================================
# RESCUE TEAM LOCATION SCHEMAS
# ==========================================

class TeamLocationCreate(BaseModel):
    latitude: float = Field(
        ge=-90,
        le=90,
        description="Simulated latitude coordinate"
    )

    longitude: float = Field(
        ge=-180,
        le=180,
        description="Simulated longitude coordinate"
    )


class TeamLocationResponse(BaseModel):
    id: int
    team_id: int
    latitude: float
    longitude: float
    updated_by: Optional[int] = None
    is_simulated: bool
    recorded_at: datetime

    class Config:
        from_attributes = True