
import { useEffect, useState } from "react";
import incidentService from "../../services/incidentService";
import { Link } from "react-router-dom";

// STATUS BADGE COLORS
const getStatusStyle = (status) => {
    const styles = {
        REPORTED: "bg-blue-100 text-blue-700",
        UNDER_REVIEW: "bg-yellow-100 text-yellow-700",
        VERIFIED: "bg-green-100 text-green-700",
        IN_PROGRESS: "bg-purple-100 text-purple-700",
        RESOLVED: "bg-emerald-100 text-emerald-700",
        REJECTED: "bg-red-100 text-red-700",
    };

    return styles[status] || "bg-slate-100 text-slate-700";
};

// SEVERITY BADGE COLORS
const getSeverityStyle = (severity) => {
    const styles = {
        LOW: "bg-green-100 text-green-700",
        MEDIUM: "bg-yellow-100 text-yellow-700",
        HIGH: "bg-orange-100 text-orange-700",
        CRITICAL: "bg-red-100 text-red-700",
    };

    return styles[severity] || "bg-slate-100 text-slate-700";
};

export default function IncidentsManagementPage() {
    const [incidents, setIncidents] = useState([]);
    const [remarks, setRemarks] = useState({});
    const [severity, setSeverity] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // SEARCH AND FILTER STATES
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [severityFilter, setSeverityFilter] = useState("ALL");
    const [disasterFilter, setDisasterFilter] = useState("ALL");

    // LOAD INCIDENTS
    const loadIncidents = async () => {
        try {
            setError("");

            const data = await incidentService.getIncidents();

            setIncidents(data);
        } catch (err) {
            setError(
                err.response?.data?.detail || "Unable to load incidents."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadIncidents();
    }, []);

    // GET REMARKS
    const getRemarks = (id) =>
        (remarks[id] || "").trim();

    // VERIFY OR REJECT INCIDENT
    const verify = async (incidentId, decision) => {
        if (getRemarks(incidentId).length < 3) {
            setError("Enter at least 3 characters of remarks first.");
            return;
        }

        try {
            setError("");
            setMessage("");

            await incidentService.verifyIncident(incidentId, {
                decision,
                remarks: getRemarks(incidentId),
            });

            setMessage(
                `Incident ${decision.toLowerCase()} successfully.`
            );

            await loadIncidents();

        } catch (err) {
            setError(
                err.response?.data?.detail || "Verification failed."
            );
        }
    };

    // UPDATE INCIDENT SEVERITY
    const manage = async (incident) => {
        const selectedSeverity = severity[incident.id];
        const currentRemarks = getRemarks(incident.id);

        if (currentRemarks.length < 3) {
            setError("Enter at least 3 characters of remarks first.");
            return;
        }

        const payload = {
            remarks: currentRemarks,
        };

        if (
            selectedSeverity &&
            selectedSeverity !== incident.severity
        ) {
            payload.severity = selectedSeverity;
        }

        if (Object.keys(payload).length === 1) {
            setError("Select a new severity before submitting.");
            return;
        }

        try {
            setError("");
            setMessage("");

            await incidentService.manageIncident(
                incident.id,
                payload
            );

            setMessage("Incident severity updated successfully.");

            await loadIncidents();

        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Management update failed."
            );
        }
    };

    // CHANGE INCIDENT STATUS
    const changeStatus = async (incident, newStatus) => {
        if (getRemarks(incident.id).length < 3) {
            setError("Enter at least 3 characters of remarks first.");
            return;
        }

        try {
            setError("");
            setMessage("");

            await incidentService.manageIncident(incident.id, {
                status: newStatus,
                remarks: getRemarks(incident.id),
            });

            setMessage(
                `Incident status changed to ${newStatus}.`
            );

            await loadIncidents();

        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Status update failed."
            );
        }
    };

    // NEXT STATUS TRANSITIONS
    const nextStatus = {
        REPORTED: "UNDER_REVIEW",
        VERIFIED: "IN_PROGRESS",
        IN_PROGRESS: "RESOLVED",
    };

    // INCIDENT STATISTICS
    const statistics = {
        total: incidents.length,

        reported: incidents.filter(
            (item) => item.status === "REPORTED"
        ).length,

        verified: incidents.filter(
            (item) => item.status === "VERIFIED"
        ).length,

        inProgress: incidents.filter(
            (item) => item.status === "IN_PROGRESS"
        ).length,

        resolved: incidents.filter(
            (item) => item.status === "RESOLVED"
        ).length,
    };

    // FILTERED INCIDENTS
    const filteredIncidents = incidents.filter((incident) => {
        const search = searchTerm.toLowerCase();

        const matchesSearch =
            incident.title?.toLowerCase().includes(search) ||
            incident.description?.toLowerCase().includes(search) ||
            String(incident.id).includes(search);

        const matchesStatus =
            statusFilter === "ALL" ||
            incident.status === statusFilter;

        const matchesSeverity =
            severityFilter === "ALL" ||
            incident.severity === severityFilter;

        const matchesDisaster =
            disasterFilter === "ALL" ||
            String(incident.disaster_type_id) === disasterFilter;

        return (
            matchesSearch &&
            matchesStatus &&
            matchesSeverity &&
            matchesDisaster
        );
    });

    // CLEAR ALL FILTERS
    const clearFilters = () => {
        setSearchTerm("");
        setStatusFilter("ALL");
        setSeverityFilter("ALL");
        setDisasterFilter("ALL");
    };

    return (
        <div className="space-y-6">

            {/* PAGE HEADER */}

            <div>
                <h1 className="text-2xl font-bold text-slate-900">
                    Incident Management
                </h1>

                <p className="mt-1 text-sm text-slate-600">
                    Review and manage simulated emergency reports.
                </p>
            </div>


            {/* SUCCESS MESSAGE */}

            {message && (
                <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
                    {message}
                </p>
            )}


            {/* ERROR MESSAGE */}

            {error && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    {error}
                </p>
            )}


            {/* INCIDENT STATISTICS */}

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">

                {[
                    {
                        label: "Total Incidents",
                        value: statistics.total,
                    },
                    {
                        label: "Reported",
                        value: statistics.reported,
                    },
                    {
                        label: "Verified",
                        value: statistics.verified,
                    },
                    {
                        label: "In Progress",
                        value: statistics.inProgress,
                    },
                    {
                        label: "Resolved",
                        value: statistics.resolved,
                    },
                ].map((stat) => (

                    <div
                        key={stat.label}
                        className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                        <p className="text-sm text-slate-500">
                            {stat.label}
                        </p>

                        <p className="mt-2 text-3xl font-bold text-slate-900">
                            {stat.value}
                        </p>
                    </div>

                ))}

            </section>


            {/* INCIDENT LIST */}

            <section className="rounded-xl border border-slate-200 bg-white p-5">

                {/* SECTION HEADER */}

                <div className="mb-4 flex items-center justify-between">

                    <h2 className="text-lg font-semibold">
                        All Incidents
                    </h2>

                    <button
                        type="button"
                        onClick={loadIncidents}
                        className="rounded-lg border px-3 py-2 text-sm hover:bg-slate-50"
                    >
                        Refresh
                    </button>

                </div>


                {/* SEARCH AND FILTERS */}

                <div className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">

                    {/* SEARCH */}

                    <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search incidents..."
                        className="rounded-lg border p-3 text-sm"
                    />


                    {/* STATUS FILTER */}

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="rounded-lg border p-3 text-sm"
                    >
                        <option value="ALL">All Statuses</option>
                        <option value="REPORTED">Reported</option>
                        <option value="UNDER_REVIEW">Under Review</option>
                        <option value="VERIFIED">Verified</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="RESOLVED">Resolved</option>
                        <option value="REJECTED">Rejected</option>
                    </select>


                    {/* SEVERITY FILTER */}

                    <select
                        value={severityFilter}
                        onChange={(e) => setSeverityFilter(e.target.value)}
                        className="rounded-lg border p-3 text-sm"
                    >
                        <option value="ALL">All Severities</option>
                        <option value="LOW">Low</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="HIGH">High</option>
                        <option value="CRITICAL">Critical</option>
                    </select>


                    {/* DISASTER TYPE FILTER */}

                    <select
                        value={disasterFilter}
                        onChange={(e) => setDisasterFilter(e.target.value)}
                        className="rounded-lg border p-3 text-sm"
                    >
                        <option value="ALL">All Disaster Types</option>
                        <option value="1">Flood</option>
                        <option value="2">Earthquake</option>
                        <option value="3">Cyclone</option>
                        <option value="4">Wildfire</option>
                        <option value="5">Landslide</option>
                        <option value="6">Industrial Accident</option>
                        <option value="7">Building Collapse</option>
                    </select>

                </div>


                {/* FILTER RESULT COUNT AND CLEAR BUTTON */}

                <div className="mb-4 flex items-center justify-between">

                    <p className="text-sm text-slate-500">
                        Showing {filteredIncidents.length} of {incidents.length} incidents
                    </p>

                    <button
                        type="button"
                        onClick={clearFilters}
                        className="text-sm text-blue-700 underline"
                    >
                        Clear Filters
                    </button>

                </div>


                {/* INCIDENT CONTENT */}

                {loading ? (

                    <p>Loading incidents...</p>

                ) : incidents.length === 0 ? (

                    <p className="text-sm text-slate-500">
                        No incidents found.
                    </p>

                ) : filteredIncidents.length === 0 ? (

                    <p className="text-sm text-slate-500">
                        No incidents match your search or filters.
                    </p>

                ) : (

                    <div className="space-y-5">

                        {filteredIncidents.map((incident) => (

                            <article
                                key={incident.id}
                                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
                            >

                                {/* INCIDENT TITLE AND STATUS */}

                                <div className="flex flex-wrap justify-between gap-2">

                                    <div>

                                        <h3 className="font-semibold">
                                            #{incident.id} – {incident.title}
                                        </h3>

                                        {/* VIEW DETAILS LINK */}

                                        <Link
                                            to={`/admin/incidents/${incident.id}`}
                                            className="mt-2 inline-block text-sm text-blue-700 underline"
                                        >
                                            View Details and Timeline
                                        </Link>

                                        {/* SEVERITY AND STATUS BADGES */}

                                        <div className="mt-3 flex flex-wrap items-center gap-2">

                                            <span className="text-xs font-medium text-slate-500">
                                                Severity:
                                            </span>

                                            <span
                                                className={`rounded-full px-3 py-1 text-xs font-semibold ${getSeverityStyle(
                                                    incident.severity
                                                )}`}
                                            >
                                                {incident.severity}
                                            </span>

                                            <span className="ml-2 text-xs font-medium text-slate-500">
                                                Status:
                                            </span>

                                            <span
                                                className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                                                    incident.status
                                                )}`}
                                            >
                                                {incident.status?.replaceAll("_", " ")}
                                            </span>

                                        </div>

                                    </div>


                                    {/* SIMULATED REPORT INDICATOR */}

                                    <span
                                        className={`inline-flex w-fit items-center whitespace-nowrap rounded-full px-2 py-1 text-xs font-medium ${incident.is_simulated
                                                ? "bg-indigo-100 text-indigo-700"
                                                : "bg-slate-100 text-slate-600"
                                            }`}
                                    >
                                        {incident.is_simulated ? "Simulated Report" : "Report"}
                                    </span>

                                </div>


                                {/* INCIDENT DESCRIPTION */}

                                <p className="mt-3 text-sm text-slate-600">
                                    {incident.description ||
                                        "No description provided."}
                                </p>


                                {/* ADMIN REMARKS */}

                                <label className="mt-4 block text-sm font-medium">
                                    Administrator remarks
                                </label>

                                <textarea
                                    rows={2}
                                    value={remarks[incident.id] || ""}
                                    onChange={(e) =>
                                        setRemarks({
                                            ...remarks,
                                            [incident.id]: e.target.value,
                                        })
                                    }
                                    className="mt-1 w-full rounded-lg border p-3"
                                    placeholder="Enter reason for this action"
                                />


                                {/* VERIFY AND REJECT */}

                                {(incident.status === "REPORTED" ||
                                    incident.status === "UNDER_REVIEW") && (

                                        <div className="mt-3 flex flex-wrap gap-2">

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    verify(incident.id, "VERIFIED")
                                                }
                                                className="rounded-lg bg-green-600 px-4 py-2 text-sm text-white"
                                            >
                                                Verify
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    verify(incident.id, "REJECTED")
                                                }
                                                className="rounded-lg bg-red-600 px-4 py-2 text-sm text-white"
                                            >
                                                Reject
                                            </button>

                                        </div>
                                    )}


                                {/* SEVERITY AND STATUS MANAGEMENT */}

                                {!["RESOLVED", "REJECTED"].includes(
                                    incident.status
                                ) && (

                                        <div className="mt-4 flex flex-wrap items-end gap-3">

                                            <div>

                                                <label className="block text-sm font-medium">
                                                    New severity
                                                </label>

                                                <select
                                                    value={
                                                        severity[incident.id] ||
                                                        incident.severity
                                                    }
                                                    onChange={(e) =>
                                                        setSeverity({
                                                            ...severity,
                                                            [incident.id]: e.target.value,
                                                        })
                                                    }
                                                    className="mt-1 rounded-lg border p-2"
                                                >
                                                    <option value="LOW">LOW</option>
                                                    <option value="MEDIUM">MEDIUM</option>
                                                    <option value="HIGH">HIGH</option>
                                                    <option value="CRITICAL">CRITICAL</option>
                                                </select>

                                            </div>


                                            <button
                                                type="button"
                                                onClick={() => manage(incident)}
                                                className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white"
                                            >
                                                Update Severity
                                            </button>


                                            {nextStatus[incident.status] && (

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        changeStatus(
                                                            incident,
                                                            nextStatus[incident.status]
                                                        )
                                                    }
                                                    className="rounded-lg border border-blue-600 px-4 py-2 text-sm text-blue-700"
                                                >
                                                    Move to {nextStatus[incident.status]}
                                                </button>

                                            )}

                                        </div>
                                    )}


                                {/* VIEW HISTORY AND UPDATES */}

                                <div className="mt-3 flex flex-wrap gap-3 text-sm">

                                    <button
                                        type="button"
                                        onClick={async () => {
                                            try {
                                                const data =
                                                    await incidentService.getHistory(
                                                        incident.id
                                                    );

                                                alert(
                                                    JSON.stringify(data, null, 2)
                                                );

                                            } catch (err) {
                                                setError(
                                                    err.response?.data?.detail ||
                                                    "Unable to load history."
                                                );
                                            }
                                        }}
                                        className="text-blue-700 underline"
                                    >
                                        View History
                                    </button>


                                    <button
                                        type="button"
                                        onClick={async () => {
                                            try {
                                                const data =
                                                    await incidentService.getUpdates(
                                                        incident.id
                                                    );

                                                alert(
                                                    JSON.stringify(data, null, 2)
                                                );

                                            } catch (err) {
                                                setError(
                                                    err.response?.data?.detail ||
                                                    "Unable to load updates."
                                                );
                                            }
                                        }}
                                        className="text-blue-700 underline"
                                    >
                                        View Updates
                                    </button>

                                </div>

                            </article>

                        ))}

                    </div>

                )}

            </section>

        </div>
    );
}
