
import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
    },
    timeout: 10000,
});

// Automatically attach JWT access token to API requests.
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("rescuenet_access_token");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        // Allow the browser to set the multipart boundary for file uploads.
        if (config.data instanceof FormData) {
            delete config.headers["Content-Type"];
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

export default api;
