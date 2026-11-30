
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck, UserPlus, ArrowLeft } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

function RegisterPage() {
    const navigate = useNavigate();
    const { register } = useAuth();

    const [form, setForm] = useState({
        name: "",
        email: "",
        phone: "",
        password: "",
        confirmPassword: "",
    });

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (event) => {
        setForm({
            ...form,
            [event.target.name]: event.target.value,
        });
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        if (form.password !== form.confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        if (form.password.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }

        setLoading(true);

        try {
            await register({
                name: form.name.trim(),
                email: form.email.trim().toLowerCase(),
                phone: form.phone.trim() || null,
                password: form.password,
            });

            navigate("/login/user", {
                replace: true,
                state: {
                    message: "Registration successful. Please sign in.",
                },
            });
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Registration failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-100 px-5 py-10">

            <div className="w-full max-w-lg">

                <Link
                    to="/"
                    className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-700"
                >
                    <ArrowLeft size={17} />
                    Back to Home
                </Link>

                <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xl sm:p-10">

                    <div className="text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-blue-700 text-white">
                            <ShieldCheck size={30} />
                        </div>

                        <h1 className="mt-5 text-2xl font-extrabold text-slate-900">
                            Create Your Account
                        </h1>

                        <p className="mt-2 text-sm text-slate-500">
                            Register as a RescueNet user.
                        </p>
                    </div>

                    {error && (
                        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="mt-8 space-y-4">

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-700">
                                Full Name
                            </label>
                            <input
                                name="name"
                                value={form.name}
                                onChange={handleChange}
                                required
                                minLength={2}
                                maxLength={120}
                                placeholder="Enter your full name"
                                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-600"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-700">
                                Email Address
                            </label>
                            <input
                                type="email"
                                name="email"
                                value={form.email}
                                onChange={handleChange}
                                required
                                placeholder="Enter your email"
                                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-600"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-700">
                                Phone Number (Optional)
                            </label>
                            <input
                                type="tel"
                                name="phone"
                                value={form.phone}
                                onChange={handleChange}
                                maxLength={20}
                                placeholder="Enter your phone number"
                                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-600"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-700">
                                Password
                            </label>
                            <input
                                type="password"
                                name="password"
                                value={form.password}
                                onChange={handleChange}
                                required
                                minLength={8}
                                maxLength={128}
                                placeholder="Create a password"
                                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-600"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-700">
                                Confirm Password
                            </label>
                            <input
                                type="password"
                                name="confirmPassword"
                                value={form.confirmPassword}
                                onChange={handleChange}
                                required
                                placeholder="Confirm your password"
                                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-600"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 py-3.5 font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
                        >
                            <UserPlus size={18} />
                            {loading ? "Creating Account..." : "Create Account"}
                        </button>

                    </form>

                    <p className="mt-7 text-center text-sm text-slate-600">
                        Already registered?{" "}
                        <Link
                            to="/login/user"
                            className="font-bold text-blue-700 hover:underline"
                        >
                            Sign In
                        </Link>
                    </p>

                </div>
            </div>
        </div>
    );
}

export default RegisterPage;
