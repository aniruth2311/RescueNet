
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { LogOut, ShieldCheck } from "lucide-react";

function DashboardPlaceholder({ title, description }) {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        // Determine login page before clearing the user session
        let loginPath = "/";

        switch (user?.role) {
            case "USER":
                loginPath = "/login/user";
                break;

            case "ADMIN":
                loginPath = "/login/admin";
                break;

            case "RESCUE_TEAM":
                loginPath = "/login/rescue-team";
                break;

            default:
                loginPath = "/";
        }

        // Revoke refresh token and clear local session
        await logout();

        // Redirect to the correct login page
        navigate(loginPath, { replace: true });
    };

    return (
        <div className="min-h-screen bg-slate-100">

            <header className="flex items-center justify-between bg-slate-950 px-6 py-5 text-white">
                <div className="flex items-center gap-3">
                    <ShieldCheck size={28} className="text-blue-400" />
                    <h1 className="text-xl font-bold">
                        RescueNet
                    </h1>
                </div>

                <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold hover:bg-red-700"
                >
                    <LogOut size={17} />
                    Logout
                </button>
            </header>

            <main className="mx-auto max-w-7xl px-6 py-12">

                <div className="rounded-2xl bg-white p-8 shadow-sm">
                    <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">
                        RescueNet Dashboard
                    </p>

                    <h2 className="mt-3 text-3xl font-extrabold text-slate-900">
                        {title}
                    </h2>

                    <p className="mt-3 text-slate-600">
                        {description}
                    </p>

                    <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-5">
                        <h3 className="font-bold text-slate-800">
                            Account Information
                        </h3>

                        <div className="mt-4 space-y-2 text-sm text-slate-600">
                            <p>Name: {user?.name}</p>
                            <p>Email: {user?.email}</p>
                            <p>Role: {user?.role}</p>
                            <p>Status: {user?.status}</p>
                        </div>
                    </div>

                    <p className="mt-8 text-sm text-slate-500">
                        Your dashboard modules will be developed in the upcoming steps.
                    </p>
                </div>

            </main>
        </div>
    );
}

export default DashboardPlaceholder;
