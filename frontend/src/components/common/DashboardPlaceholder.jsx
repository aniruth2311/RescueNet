
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import {
    LogOut,
    ShieldCheck,
    Bot,
    ArrowRight,
} from "lucide-react";

function DashboardPlaceholder({ title, description }) {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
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

        await logout();
        navigate(loginPath, { replace: true });
    };

    const isUser = user?.role === "USER";

    return (
        <div className="min-h-screen bg-slate-100">

            {/* Header */}
            <header className="flex flex-wrap items-center justify-between gap-4 bg-slate-950 px-6 py-5 text-white">

                <div className="flex items-center gap-3">
                    <ShieldCheck size={28} className="text-blue-400" />

                    <h1 className="text-xl font-bold">
                        RescueNet
                    </h1>
                </div>

                <div className="flex flex-wrap items-center gap-3">

                    {/* User Portal Navigation */}
                    {isUser && (
                        <>
                            <button
                                type="button"
                                onClick={() => navigate("/user/dashboard")}
                                className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold transition hover:bg-slate-700"
                            >
                                Dashboard
                            </button>

                            <button
                                type="button"
                                onClick={() => navigate("/user/chatbot")}
                                className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold transition hover:bg-blue-700"
                            >
                                <Bot size={18} />
                                AI Chatbot
                            </button>
                        </>
                    )}

                    {/* Logout */}
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold transition hover:bg-red-700"
                    >
                        <LogOut size={17} />
                        Logout
                    </button>

                </div>
            </header>

            {/* Dashboard Content */}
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

                    {/* Account Information */}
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

                    {/* AI Chatbot Launch Card - USER only */}
                    {isUser && (
                        <div className="mt-8 rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-6">

                            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

                                <div className="flex items-start gap-4">

                                    <div className="rounded-xl bg-blue-600 p-3 text-white">
                                        <Bot size={30} />
                                    </div>

                                    <div>
                                        <h3 className="text-lg font-bold text-slate-900">
                                            RescueNet AI Assistant
                                        </h3>

                                        <p className="mt-2 max-w-xl text-sm text-slate-600">
                                            Get general educational information about
                                            disaster preparedness, safety precautions
                                            and recovery through the RescueNet AI chatbot.
                                        </p>
                                    </div>

                                </div>

                                <button
                                    type="button"
                                    onClick={() => navigate("/user/chatbot")}
                                    className="flex shrink-0 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                                >
                                    Open AI Chatbot
                                    <ArrowRight size={18} />
                                </button>

                            </div>

                        </div>
                    )}

                    {!isUser && (
                        <p className="mt-8 text-sm text-slate-500">
                            Your dashboard modules will be developed in the upcoming steps.
                        </p>
                    )}

                </div>

            </main>
        </div>
    );
}

export default DashboardPlaceholder;
