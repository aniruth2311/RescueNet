import api from "./api";

const incidentService = {
    // USER: Create an emergency report
    createIncident: async (incidentData) => {
        const response = await api.post("/incidents/", incidentData);
        return response.data;
    },

    // List incidents visible to the logged-in user
    getIncidents: async (params = {}) => {
        const response = await api.get("/incidents/", { params });
        return response.data;
    },

    // Get one incident
    getIncident: async (incidentId) => {
        const response = await api.get(`/incidents/${incidentId}`);
        return response.data;
    },

    // ADMIN: Verify or reject an incident
    verifyIncident: async (incidentId, data) => {
        const response = await api.patch(
            `/incidents/${incidentId}/verification`,
            data
        );
        return response.data;
    },

    // ADMIN: Update severity or status
    manageIncident: async (incidentId, data) => {
        const response = await api.patch(
            `/incidents/${incidentId}/management`,
            data
        );
        return response.data;
    },

    // Get incident updates
    getUpdates: async (incidentId, params = {}) => {
        const response = await api.get(
            `/incidents/${incidentId}/updates`,
            { params }
        );
        return response.data;
    },

    // Get incident status history
    getHistory: async (incidentId, params = {}) => {
        const response = await api.get(
            `/incidents/${incidentId}/history`,
            { params }
        );
        return response.data;
    },

    // Upload incident media
    uploadMedia: async (incidentId, file) => {
        const formData = new FormData();
        formData.append("file", file);

        const response = await api.post(
            `/incidents/${incidentId}/media`,
            formData
        );

        return response.data;
    },

    // List incident media
    getMedia: async (incidentId) => {
        const response = await api.get(`/incidents/${incidentId}/media`);
        return response.data;
    },

    // Download incident media
    downloadMedia: async (mediaId) => {
        const response = await api.get(
            `/incidents/media/${mediaId}/download`,
            { responseType: "blob" }
        );
        return response.data;
    },

    // ADMIN: Delete incident media
    deleteMedia: async (mediaId) => {
        const response = await api.delete(`/incidents/media/${mediaId}`);
        return response.data;
    },
};

export default incidentService;