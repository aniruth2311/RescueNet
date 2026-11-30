from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from typing import Optional, Literal
from typing import Optional, Literal
from pydantic import BaseModel, Field, model_validator

class UserRegister(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=8, max_length=128)
    phone: Optional[str] = Field(default=None, max_length=20)


class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    phone: Optional[str]
    role: str
    status: str

    model_config = ConfigDict(from_attributes=True)

class UserLogin(BaseModel):
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=1, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserResponse


class RefreshTokenRequest(BaseModel):
    refresh_token: str = Field(min_length=20, max_length=255)


class LogoutRequest(BaseModel):
    refresh_token: str = Field(min_length=20, max_length=255)

class RescueTeamRegister(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=8, max_length=128)
    phone: Optional[str] = Field(default=None, max_length=20)

class UserStatusUpdate(BaseModel):
    status: Literal["ACTIVE", "SUSPENDED"]

from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field


class IncidentCreate(BaseModel):
    disaster_type_id: int = Field(gt=0)

    title: str = Field(
        min_length=3,
        max_length=200
    )

    description: Optional[str] = None

    severity: Literal[
        "LOW",
        "MEDIUM",
        "HIGH",
        "CRITICAL"
    ] = "MEDIUM"

    latitude: Optional[float] = Field(
        default=None,
        ge=-90,
        le=90
    )

    longitude: Optional[float] = Field(
        default=None,
        ge=-180,
        le=180
    )

    location_description: Optional[str] = Field(
        default=None,
        max_length=255
    )


class IncidentResponse(BaseModel):
    id: int
    reported_by: Optional[int] = None
    disaster_type_id: int
    title: str
    description: Optional[str] = None
    severity: str
    status: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    location_description: Optional[str] = None
    is_simulated: bool
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


from typing import Literal


class IncidentVerificationRequest(BaseModel):
    decision: Literal["VERIFIED", "REJECTED"]

    remarks: str = Field(
        min_length=3,
        max_length=2000
    )

class IncidentManagementUpdate(BaseModel):
    severity: Optional[Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]] = None

    status: Optional[Literal[
        "UNDER_REVIEW",
        "IN_PROGRESS",
        "RESOLVED"
    ]] = None

    remarks: str = Field(min_length=3, max_length=2000)

    @model_validator(mode="after")
    def validate_update_fields(self):
        if self.severity is None and self.status is None:
            raise ValueError(
                "At least one field (severity or status) must be provided."
            )
        return self

from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class IncidentUpdateResponse(BaseModel):
    id: int
    incident_id: int
    updated_by: Optional[int] = None
    message: str
    status: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        orm_mode = True


class IncidentStatusHistoryResponse(BaseModel):
    id: int
    incident_id: int
    changed_by: Optional[int] = None
    old_status: Optional[str] = None
    new_status: str
    remarks: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        orm_mode = True