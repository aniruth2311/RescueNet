
from sqlalchemy.ext.automap import automap_base
from app.database import engine

# Reflect the existing MySQL database tables.
ReflectedBase = automap_base()


def load_models():
    ReflectedBase.prepare(autoload_with=engine)


load_models()


# Existing model references
Users = ReflectedBase.classes.users
Incidents = ReflectedBase.classes.incidents
DisasterTypes = ReflectedBase.classes.disaster_types

RescueTeams = ReflectedBase.classes.rescue_teams
RescueMissions = ReflectedBase.classes.rescue_missions
Resources = ReflectedBase.classes.resources
Shelters = ReflectedBase.classes.shelters

SimulationScenarios = ReflectedBase.classes.simulation_scenarios
SimulationEvents = ReflectedBase.classes.simulation_events

RefreshTokens = ReflectedBase.classes.refresh_tokens
AuditLogs = ReflectedBase.classes.audit_logs

IncidentUpdates = ReflectedBase.classes.incident_updates
IncidentStatusHistory = ReflectedBase.classes.incident_status_history
IncidentMedia = ReflectedBase.classes.incident_media


# Phase 7: Rescue Management model references
TeamMembers = ReflectedBase.classes.team_members
MissionUpdates = ReflectedBase.classes.mission_updates
ResourceAllocations = ReflectedBase.classes.resource_allocations
ShelterUpdates = ReflectedBase.classes.shelter_updates
TeamLocationUpdates = ReflectedBase.classes.team_location_updates