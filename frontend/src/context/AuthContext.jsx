
import { createContext, useContext, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => {
        try {
            const savedUser = localStorage.getItem("rescuenet_user");
            return savedUser ? JSON.parse(savedUser) : null;
        } catch {
            return null;
        }
    });

    const [accessToken, setAccessToken] = useState(
        () => localStorage.getItem("rescuenet_access_token")
    );

    const saveSession = (data) => {
        localStorage.setItem("rescuenet_access_token", data.access_token);
        localStorage.setItem("rescuenet_refresh_token", data.refresh_token);
        localStorage.setItem("rescuenet_user", JSON.stringify(data.user));

        setAccessToken(data.access_token);
        setUser(data.user);
    };

    const login = async (email, password, expectedRole) => {
        const response = await api.post("/auth/login", {
            email,
            password,
        });

        const data = response.data;

        // Do not allow a user to enter a different role's portal.
        if (data.user.role !== expectedRole) {
            try {
                await api.post("/auth/logout", {
                    refresh_token: data.refresh_token,
                });
            } catch {
                // The frontend still rejects the wrong portal login.
            }

            throw new Error(
                `This account does not have access to the ${expectedRole} portal.`
            );
        }

        saveSession(data);

        return data.user;
    };

    const register = async (formData) => {
        const response = await api.post("/auth/register", formData);
        return response.data;
    };

    const logout = async () => {
        const refreshToken = localStorage.getItem(
            "rescuenet_refresh_token"
        );

        if (refreshToken) {
            try {
                await api.post("/auth/logout", {
                    refresh_token: refreshToken,
                });
            } catch {
                // Always clear the local session even if the server is unavailable.
            }
        }

        localStorage.removeItem("rescuenet_access_token");
        localStorage.removeItem("rescuenet_refresh_token");
        localStorage.removeItem("rescuenet_user");

        setAccessToken(null);
        setUser(null);
    };

    const value = {
        user,
        accessToken,
        isAuthenticated: Boolean(user && accessToken),
        login,
        register,
        logout,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used inside AuthProvider");
    }

    return context;
}
