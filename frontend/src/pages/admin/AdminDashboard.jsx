
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import incidentService from "../../services/incidentService";

// Status badge colors
const statusColors = {
    REPORTED: "bg-blue-100 text-blue-700",
    UNDER_REVIEW: "bg-yellow-100 text-yellow-700",
    VERIFIED: "bg-green-100 text-green-700",
    IN_PROGRESS: "bg-purple-100 text-purple-700",
    RESOLVED: "bg-emerald-100 text-emerald-700",
    REJECTED: "bg-red-100 text-red-700",
};

// Severity badge colors
const severityColors = {
    LOW: "bg-green-100 text-green-700",
    MEDIUM: "bg-yellow-100 text-yellow-700",
    HIGH: "bg-orange-100 text-orange-700",
    CRITICAL: "bg-red-100 text-red-700",
};

export default function AdminDashboard() {
    const [incidents, setIncidents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Load dashboard information
    const loadDashboard = async () => {
        try {
            setError("");
            setLoading(true);

            const data = await incidentService.getIncidents();
            setIncidents(data);
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to load dashboard information."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDashboard();
    }, []);

    // Incident statistics
    const statistics = [
        {
            label: "Total Incidents",
            value: incidents.length,
            color: "border-blue-500",
        },
        {
            label: "Reported",
            value: incidents.filter(
                (item) => item.status === "REPORTED"
            ).length,
            color: "border-yellow-500",
        },
        {
            label: "Verified",
            value: incidents.filter(
                (item) => item.status === "VERIFIED"
            ).length,
            color: "border-green-500",
        },
        {
            label: "In Progress",
            value: incidents.filter(
                (item) => item.status === "IN_PROGRESS"
            ).length,
            color: "border-purple-500",
        },
        {
            label: "Resolved",
            value: incidents.filter(
                (item) => item.status === "RESOLVED"
            ).length,
            color: "border-emerald-500",
        },
        {
            label: "Rejected",
            value: incidents.filter(
                (item) => item.status === "REJECTED"
            ).length,
            color: "border-red-500",
        },
    ];

    // Get five most recent incidents
    const recentIncidents = [...incidents]
        .sort(
            (a, b) =>
                new Date(b.created_at || 0) -
                new Date(a.created_at || 0)
        )
        .slice(0, 5);

    // Count critical incidents
    const criticalIncidents = incidents.filter(
        (item) => item.severity === "CRITICAL"
    ).length;

    if (loading) {
        return (
            <div className="p-6 text-slate-600">
                Loading Admin Dashboard...
            </div>
        );
    }

    return (
        <div className="space-y-6">

            {/* HEADER */}

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">
                        Admin Dashboard
                    </h1>

                    <p className="mt-1 text-sm text-slate-600">
                        Overview of RescueNet incident management.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={loadDashboard}
                        className="rounded-lg border px-4 py-2 text-sm hover:bg-slate-50"
                    >
                        Refresh Dashboard
                    </button>
                </div>
            </div>

            {/* ERROR */}

            {error && (
                <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            {/* STATISTICS */}

            <section>
                <h2 className="mb-4 text-lg font-semibold">
                    Incident Overview
                </h2>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {statistics.map((stat) => (
                        <div
                            key={stat.label}
                            className={`rounded-xl border border-slate-200 border-l-4 ${stat.color} bg-white p-5 shadow-sm`}
                        >
                            <p className="text-sm text-slate-500">
                                {stat.label}
                            </p>

                            <p className="mt-2 text-3xl font-bold text-slate-900">
                                {stat.value}
                            </p>
                        </div>
                    ))}
                </div>
            </section>

            {/* CRITICAL INCIDENT WARNING */}

            {criticalIncidents > 0 && (
                <section className="rounded-xl border border-red-200 bg-red-50 p-5">
                    <h2 className="font-semibold text-red-800">
                        Critical Incidents
                    </h2>

                    <p className="mt-1 text-sm text-red-700">
                        {criticalIncidents} incident(s) currently have
                        CRITICAL severity and may require priority review.
                    </p>
                </section>
            )}

            {/* QUICK ACTIONS */}

            <section className="rounded-xl border bg-white p-5">
                <h2 className="mb-4 text-lg font-semibold">
                    Quick Actions
                </h2>

                <div className="flex flex-wrap gap-3">
                    <Link
                        to="/admin/incidents"
                        className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700"
                    >
                        Manage Incidents
                    </Link>

                    <Link
                        to="/admin/incidents"
                        className="rounded-lg border px-5 py-3 text-sm font-medium hover:bg-slate-50"
                    >
                        Review Emergency Reports
                    </Link>
                </div>
            </section>

            {/* RECENT INCIDENTS */}

            <section className="rounded-xl border bg-white p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-semibold">
                        Recent Incidents
                    </h2>

                    <Link
                        to="/admin/incidents"
                        className="text-sm text-blue-700 underline"
                    >
                        View All Incidents
                    </Link>
                </div>

                {recentIncidents.length === 0 ? (
                    <p className="text-sm text-slate-500">
                        No incidents are currently available.
                    </p>
                ) : (
                    <div className="space-y-3">
                        {recentIncidents.map((incident) => (
                            <article
                                key={incident.id}
                                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"
                            >
                                <div>
                                    <h3 className="font-medium text-slate-900">
                                        #{incident.id} – {incident.title}
                                    </h3>

                                    <p className="mt-1 text-xs text-slate-500">
                                        {incident.created_at
                                            ? new Date(
                                                incident.created_at
                                            ).toLocaleString()
                                            : "Date unavailable"}
                                    </p>

                                    <div className="mt-2 flex flex-wrap gap-2">
                                        {/* Severity Badge */}

                                        <span
                                            className={`rounded-full px-3 py-1 text-xs font-semibold ${severityColors[
                                                incident.severity
                                                ] || "bg-slate-100 text-slate-700"
                                                }`}
                                        >
                                            {incident.severity}
                                        </span>

                                        {/* Status Badge */}

                                        <span
                                            className={`rounded-full px-3 py-1 text-xs font-semibold ${statusColors[
                                                incident.status
                                                ] || "bg-slate-100 text-slate-700"
                                                }`}
                                        >
                                            {incident.status?.replaceAll(
                                                "_",
                                                " "
                                            )}
                                        </span>
                                    </div>
                                </div>

                                <Link
                                    to={`/admin/incidents/${incident.id}`}
                                    className="text-sm text-blue-700 underline"
                                >
                                    View Details
                                </Link>
                            </article>
                        ))}
                    </div>
                )}
            </section>

            {/* DASHBOARD INFORMATION */}

            <p className="text-xs text-slate-500">
                Dashboard figures represent incidents returned by the
                current incident API. They are not independent live
                disaster-monitoring measurements.
            </p>

        </div>
    );
}
