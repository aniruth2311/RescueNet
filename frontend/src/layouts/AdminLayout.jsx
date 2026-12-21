
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AdminLayout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate("/login/admin", { replace: true });
    };

    const navigation = [
        {
            name: "Dashboard",
            path: "/admin/dashboard",
        },
        {
            name: "Incident Management",
            path: "/admin/incidents",
        },
        {
            name: "AI Chatbot",
            path: "/admin/chatbot",
        },
        {
            name: "Rescue Management",
            path: "/admin/rescue-management",
        },
        {
            name: "Resource & Shelter Management",
            path: "/admin/resource-shelter-management",
        },
        {
            name: "Disaster Map",
            path: "/admin/disaster-map",
        },
        {
            name: "3D Virtual City",
            path: "/admin/virtual-city",
        },
    ];

    return (
        <div className="min-h-screen bg-slate-100">

            {/* ADMIN HEADER */}
            <header className="sticky top-0 z-[2000] border-b bg-white shadow-sm">
                <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4">

                    <div>
                        <h1 className="text-xl font-bold text-blue-700">
                            RescueNet
                        </h1>
                        <p className="text-xs text-slate-500">
                            Disaster Management Platform
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="hidden text-right sm:block">
                            <p className="text-sm font-semibold text-slate-800">
                                {user?.name || "Administrator"}
                            </p>
                            <p className="text-xs text-slate-500">
                                Administrator
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={handleLogout}
                            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                        >
                            Logout
                        </button>
                    </div>
                </div>
            </header>

            {/* ADMIN NAVIGATION */}
            <nav className="relative z-10 border-b bg-white">
                <div className="mx-auto flex max-w-7xl flex-wrap gap-2 px-4 py-3">

                    {navigation.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === "/admin/dashboard"}
                            className={({ isActive }) =>
                                `rounded-lg px-4 py-2 text-sm font-medium transition ${isActive
                                    ? "bg-blue-600 text-white"
                                    : "text-slate-600 hover:bg-slate-100"
                                }`
                            }
                        >
                            {item.name}
                        </NavLink>
                    ))}

                </div>
            </nav>

            {/* PAGE CONTENT */}
            <main className="relative z-0 isolate mx-auto max-w-7xl px-4 py-6">
                <Outlet />
            </main>

            {/* FOOTER */}
            <footer className="relative z-0 border-t bg-white py-4 text-center text-xs text-slate-500">
                RescueNet © {new Date().getFullYear()} | Admin Portal
            </footer>

        </div>
    );
}
