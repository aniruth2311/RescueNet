
import { useState } from "react";
import {
    Link,
    useNavigate,
    useParams,
    useLocation,
} from "react-router-dom";

import {
    ShieldCheck,
    Eye,
    EyeOff,
    ArrowLeft,
    LockKeyhole,
    Mail,
    AlertCircle,
    CheckCircle,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

const portalDetails = {
    user: {
        title: "User Login",
        description: "Access your RescueNet user account.",
        role: "USER",
    },

    admin: {
        title: "Administrator Login",
        description: "Access the RescueNet administration portal.",
        role: "ADMIN",
    },

    "rescue-team": {
        title: "Rescue Team Login",
        description: "Access your rescue operations portal.",
        role: "RESCUE_TEAM",
    },
};

function LoginPage() {
    const { role } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    const { login } = useAuth();

    const portal = portalDetails[role];

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    // Registration success message
    const successMessage = location.state?.message || "";

    // Handle invalid portal
    if (!portal) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-100 px-5">
                <div className="rounded-xl bg-white p-8 text-center shadow-lg">
                    <AlertCircle
                        size={40}
                        className="mx-auto text-red-500"
                    />

                    <h2 className="mt-4 text-xl font-bold text-slate-900">
                        Invalid Login Portal
                    </h2>

                    <p className="mt-2 text-sm text-slate-500">
                        The requested login portal does not exist.
                    </p>

                    <Link
                        to="/"
                        className="mt-6 inline-block rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800"
                    >
                        Return to Home
                    </Link>
                </div>
            </div>
        );
    }

    // Handle login
    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");
        setLoading(true);

        try {
            const loggedInUser = await login(
                email.trim(),
                password,
                portal.role
            );

            // Redirect based on authenticated role
            switch (loggedInUser.role) {
                case "USER":
                    navigate("/user/dashboard", {
                        replace: true,
                    });
                    break;

                case "ADMIN":
                    navigate("/admin/dashboard", {
                        replace: true,
                    });
                    break;

                case "RESCUE_TEAM":
                    navigate("/rescue/dashboard", {
                        replace: true,
                    });
                    break;

                default:
                    setError("Your account has an unsupported role.");
            }
        } catch (err) {
            const errorMessage =
                err.response?.data?.detail ||
                err.message ||
                "Login failed. Please check your credentials.";

            setError(
                typeof errorMessage === "string"
                    ? errorMessage
                    : "Unable to log in. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-100 px-5 py-10">

            <div className="w-full max-w-md">

                {/* Back to Home */}
                <Link
                    to="/"
                    className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-blue-700"
                >
                    <ArrowLeft size={17} />
                    Back to Home
                </Link>

                {/* Login Card */}
                <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xl sm:p-10">

                    {/* Header */}
                    <div className="text-center">

                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-blue-700 text-white shadow-md">
                            <ShieldCheck size={30} />
                        </div>

                        <h1 className="mt-5 text-2xl font-extrabold text-slate-900">
                            RescueNet
                        </h1>

                        <h2 className="mt-2 text-xl font-bold text-blue-700">
                            {portal.title}
                        </h2>

                        <p className="mt-2 text-sm text-slate-500">
                            {portal.description}
                        </p>

                    </div>

                    {/* Registration Success Message */}
                    {successMessage && (
                        <div className="mt-6 flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                            <CheckCircle
                                size={18}
                                className="mt-0.5 shrink-0"
                            />

                            <span>{successMessage}</span>
                        </div>
                    )}

                    {/* Login Error */}
                    {error && (
                        <div
                            role="alert"
                            className="mt-6 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                        >
                            <AlertCircle
                                size={18}
                                className="mt-0.5 shrink-0"
                            />

                            <span>{error}</span>
                        </div>
                    )}

                    {/* Login Form */}
                    <form
                        onSubmit={handleSubmit}
                        className="mt-8 space-y-5"
                    >

                        {/* Email */}
                        <div>

                            <label
                                htmlFor="email"
                                className="mb-2 block text-sm font-semibold text-slate-700"
                            >
                                Email Address
                            </label>

                            <div className="relative">

                                <Mail
                                    size={18}
                                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                                />

                                <input
                                    id="email"
                                    type="email"
                                    name="email"
                                    required
                                    autoComplete="email"
                                    value={email}
                                    onChange={(e) => {
                                        setEmail(e.target.value);
                                        setError("");
                                    }}
                                    placeholder="Enter your email"
                                    disabled={loading}
                                    className="w-full rounded-lg border border-slate-300 py-3 pl-11 pr-4 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
                                />

                            </div>
                        </div>

                        {/* Password */}
                        <div>

                            <label
                                htmlFor="password"
                                className="mb-2 block text-sm font-semibold text-slate-700"
                            >
                                Password
                            </label>

                            <div className="relative">

                                <LockKeyhole
                                    size={18}
                                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                                />

                                <input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    required
                                    autoComplete="current-password"
                                    value={password}
                                    onChange={(e) => {
                                        setPassword(e.target.value);
                                        setError("");
                                    }}
                                    placeholder="Enter your password"
                                    disabled={loading}
                                    className="w-full rounded-lg border border-slate-300 py-3 pl-11 pr-12 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
                                />

                                {/* Password Visibility */}
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowPassword((previous) => !previous)
                                    }
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-blue-700"
                                    aria-label={
                                        showPassword
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                    aria-pressed={showPassword}
                                >
                                    {showPassword ? (
                                        <EyeOff size={19} />
                                    ) : (
                                        <Eye size={19} />
                                    )}
                                </button>

                            </div>
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={loading || !email.trim() || !password}
                            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 py-3.5 font-semibold text-white shadow-md transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <LockKeyhole size={18} />

                            {loading ? "Signing in..." : "Sign In"}
                        </button>

                    </form>

                    {/* User Registration Link */}
                    {role === "user" && (
                        <p className="mt-7 text-center text-sm text-slate-600">
                            Don't have an account?{" "}

                            <Link
                                to="/register"
                                className="font-bold text-blue-700 hover:underline"
                            >
                                Create Account
                            </Link>
                        </p>
                    )}

                    {/* Security Message */}
                    <p className="mt-7 text-center text-xs text-slate-400">
                        Secure role-based access to RescueNet.
                    </p>

                </div>

                {/* Footer */}
                <p className="mt-6 text-center text-xs text-slate-400">
                    RescueNet — Virtual Disaster Management Platform
                </p>

            </div>
        </div>
    );
}

export default LoginPage;
