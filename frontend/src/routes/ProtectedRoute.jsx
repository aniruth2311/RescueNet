
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function ProtectedRoute({ allowedRoles }) {
    const { user, isAuthenticated } = useAuth();

    // Role-based login destinations
    const roleLoginPaths = {
        USER: "/login/user",
        ADMIN: "/login/admin",
        RESCUE_TEAM: "/login/rescue-team",
    };

    // Identify the login page for this protected route
    const loginPath =
        roleLoginPaths[allowedRoles?.[0]] || "/";

    // Redirect unauthenticated users to the correct login page
    if (!isAuthenticated) {
        return <Navigate to={loginPath} replace />;
    }

    // Prevent users from accessing another role's portal
    if (!allowedRoles.includes(user.role)) {
        return <Navigate to="/" replace />;
    }

    return <Outlet />;
}

export default ProtectedRoute;
