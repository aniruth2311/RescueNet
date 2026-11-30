
import api from "./api";

const rescueService = {
    // =========================================
    // RESCUE TEAM MANAGEMENT
    // =========================================

    getTeams: async () => {
        const response = await api.get("/rescue/teams");
        return response.data;
    },

    getMyTeam: async () => {
        const response = await api.get("/rescue/my-team");
        return response.data;
    },

    getMyTeamMissions: async () => {
        const response = await api.get("/rescue/missions/my-team");
        return response.data;
    },

    getMissions: async () => {
        const response = await api.get("/rescue/missions");
        return response.data;
    },

    getMission: async (missionId) => {
        const response = await api.get(`/rescue/missions/${missionId}`);
        return response.data;
    },

    updateMissionStatus: async (missionId, data) => {
        const response = await api.patch(
            `/rescue/missions/${missionId}/status`,
            data
        );
        return response.data;
    },

    updateMyTeamLocation: async (locationData) => {
        const response = await api.post(
            "/rescue/teams/me/location",
            locationData
        );
        return response.data;
    },

    getLatestTeamLocation: async (teamId) => {
        const response = await api.get(
            `/rescue/teams/${teamId}/location/latest`
        );
        return response.data;
    },

    getTeamLocationHistory: async (teamId) => {
        const response = await api.get(
            `/rescue/teams/${teamId}/location/history`
        );
        return response.data;
    },

    // =========================================
    // RESOURCE MANAGEMENT
    // =========================================

    getResources: async () => {
        const response = await api.get("/rescue/resources");
        return response.data;
    },

    getResource: async (resourceId) => {
        const response = await api.get(`/rescue/resources/${resourceId}`);
        return response.data;
    },

    createResource: async (resourceData) => {
        const response = await api.post(
            "/rescue/resources",
            resourceData
        );
        return response.data;
    },

    updateResource: async (resourceId, resourceData) => {
        const response = await api.patch(
            `/rescue/resources/${resourceId}`,
            resourceData
        );
        return response.data;
    },

    allocateResourceToMission: async (missionId, allocationData) => {
        const response = await api.post(
            `/rescue/missions/${missionId}/resources`,
            allocationData
        );
        return response.data;
    },

    getMissionResourceAllocations: async (missionId) => {
        const response = await api.get(
            `/rescue/missions/${missionId}/resources`
        );
        return response.data;
    },

    returnResourceAllocation: async (allocationId) => {
        const response = await api.patch(
            `/rescue/resources/allocations/${allocationId}/return`
        );
        return response.data;
    },

    // =========================================
    // SHELTER MANAGEMENT
    // =========================================

    getShelters: async () => {
        const response = await api.get("/rescue/shelters");
        return response.data;
    },

    getShelter: async (shelterId) => {
        const response = await api.get(`/rescue/shelters/${shelterId}`);
        return response.data;
    },

    createShelter: async (shelterData) => {
        const response = await api.post(
            "/rescue/shelters",
            shelterData
        );
        return response.data;
    },

    updateShelter: async (shelterId, shelterData) => {
        const response = await api.patch(
            `/rescue/shelters/${shelterId}`,
            shelterData
        );
        return response.data;
    },

    updateShelterCapacity: async (shelterId, capacityData) => {
        const response = await api.patch(
            `/rescue/shelters/${shelterId}/capacity`,
            capacityData
        );
        return response.data;
    },

    getShelterUpdateHistory: async (shelterId) => {
        const response = await api.get(
            `/rescue/shelters/${shelterId}/updates`
        );
        return response.data;
    },
};

export default rescueService;
