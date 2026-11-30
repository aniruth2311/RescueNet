
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    Activity,
    AlertCircle,
    CheckCircle2,
    Clock,
    LogOut,
    MapPin,
    RefreshCw,
    ShieldCheck,
    Truck,
    Users,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import rescueService from "../../services/rescueService";

const nextStatuses = {
    ASSIGNED: ["ACCEPTED", "CANCELLED"],
    ACCEPTED: ["IN_PROGRESS", "CANCELLED"],
    IN_PROGRESS: ["COMPLETED", "CANCELLED"],
};

const statusStyles = {
    ASSIGNED: "bg-blue-100 text-blue-700",
    ACCEPTED: "bg-indigo-100 text-indigo-700",
    IN_PROGRESS: "bg-amber-100 text-amber-700",
    COMPLETED: "bg-green-100 text-green-700",
    CANCELLED: "bg-red-100 text-red-700",
};

function formatDate(value) {
    if (!value) return "Not available";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "Not available"
        : date.toLocaleString();
}

export default function RescueDashboardPage() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const [team, setTeam] = useState(null);
    const [missions, setMissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionMessage, setActionMessage] = useState("");
    const [updatingMission, setUpdatingMission] = useState(null);

    const [latitude, setLatitude] = useState("13.0827");
    const [longitude, setLongitude] = useState("80.2707");
    const [locationLoading, setLocationLoading] = useState(false);
    const [locationMessage, setLocationMessage] = useState("");
    const [latestLocation, setLatestLocation] = useState(null);

    const loadDashboard = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const [teamData, missionData] = await Promise.all([
                rescueService.getMyTeam(),
                rescueService.getMyTeamMissions(),
            ]);

            setTeam(teamData);
            setMissions(Array.isArray(missionData) ? missionData : []);
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to load rescue dashboard data."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadDashboard();
    }, [loadDashboard]);

    const handleMissionStatus = async (missionId, newStatus) => {
        const message =
            `Status updated to ${newStatus} through the RescueNet team dashboard.`;

        setUpdatingMission(missionId);
        setError("");
        setActionMessage("");

        try {
            await rescueService.updateMissionStatus(missionId, {
                status: newStatus,
                message,
            });

            setActionMessage(
                `Mission #${missionId} updated to ${newStatus}.`
            );

            await loadDashboard();
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to update mission status."
            );
        } finally {
            setUpdatingMission(null);
        }
    };

    const handleLocationSubmit = async (event) => {
        event.preventDefault();

        const lat = Number(latitude);
        const lng = Number(longitude);

        if (
            !Number.isFinite(lat) ||
            !Number.isFinite(lng) ||
            lat < -90 ||
            lat > 90 ||
            lng < -180 ||
            lng > 180
        ) {
            setLocationMessage(
                "Enter valid latitude (-90 to 90) and longitude (-180 to 180)."
            );
            return;
        }

        setLocationLoading(true);
        setLocationMessage("");

        try {
            const result = await rescueService.updateMyTeamLocation({
                latitude: lat,
                longitude: lng,
            });

            setLatestLocation(result);
            setLocationMessage(
                "Simulated team location update submitted successfully."
            );
        } catch (err) {
            setLocationMessage(
                err.response?.data?.detail ||
                "Unable to submit simulated location."
            );
        } finally {
            setLocationLoading(false);
        }
    };

    const handleLogout = async () => {
        await logout();
        navigate("/login/rescue-team", { replace: true });
    };

    const activeMissions = missions.filter((mission) =>
        ["ASSIGNED", "ACCEPTED", "IN_PROGRESS"].includes(mission.status)
    ).length;

    const completedMissions = missions.filter(
        (mission) => mission.status === "COMPLETED"
    ).length;

    return (
        <div className="min-h-screen bg-slate-100">
            <header className="bg-slate-950 px-5 py-5 text-white shadow-lg">
                <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <ShieldCheck className="text-blue-400" size={30} />
                        <div>
                            <h1 className="text-xl font-bold">RescueNet</h1>
                            <p className="text-xs text-slate-400">
                                Rescue Team Portal
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <span className="text-sm text-slate-300">
                            {user?.name || "Rescue Team Member"}
                        </span>

                        <button
                            type="button"
                            onClick={handleLogout}
                            className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold hover:bg-red-700"
                        >
                            <LogOut size={16} />
                            Logout
                        </button>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-7xl space-y-6 px-5 py-8">
                <section className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">
                            Operations Center
                        </p>
                        <h2 className="mt-1 text-3xl font-extrabold text-slate-900">
                            Rescue Team Dashboard
                        </h2>
                        <p className="mt-2 text-sm text-slate-600">
                            Manage assigned missions and submit simulated team updates.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-3">
                        <Link
                            to="/rescue/incidents"
                            className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
                        >
                            View Incidents
                        </Link>

                        <button
                            type="button"
                            onClick={loadDashboard}
                            disabled={loading}
                            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                            <RefreshCw size={16} />
                            Refresh
                        </button>
                    </div>
                </section>

                {error && (
                    <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        <AlertCircle size={19} />
                        <p>{error}</p>
                    </div>
                )}

                {actionMessage && (
                    <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                        <CheckCircle2 size={19} />
                        {actionMessage}
                    </div>
                )}

                {loading ? (
                    <div className="rounded-xl bg-white p-10 text-center text-slate-500 shadow-sm">
                        Loading rescue operations...
                    </div>
                ) : (
                    <>
                        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <div className="rounded-xl border bg-white p-5 shadow-sm">
                                <Users className="text-blue-600" size={25} />
                                <p className="mt-4 text-sm text-slate-500">
                                    Assigned Team
                                </p>
                                <h3 className="mt-1 text-xl font-bold text-slate-900">
                                    {team?.name || "No team assigned"}
                                </h3>
                            </div>

                            <div className="rounded-xl border bg-white p-5 shadow-sm">
                                <Activity className="text-amber-600" size={25} />
                                <p className="mt-4 text-sm text-slate-500">
                                    Active Missions
                                </p>
                                <h3 className="mt-1 text-3xl font-bold text-slate-900">
                                    {activeMissions}
                                </h3>
                            </div>

                            <div className="rounded-xl border bg-white p-5 shadow-sm">
                                <CheckCircle2 className="text-green-600" size={25} />
                                <p className="mt-4 text-sm text-slate-500">
                                    Completed Missions
                                </p>
                                <h3 className="mt-1 text-3xl font-bold text-slate-900">
                                    {completedMissions}
                                </h3>
                            </div>

                            <div className="rounded-xl border bg-white p-5 shadow-sm">
                                <Truck className="text-indigo-600" size={25} />
                                <p className="mt-4 text-sm text-slate-500">
                                    Total Assigned Missions
                                </p>
                                <h3 className="mt-1 text-3xl font-bold text-slate-900">
                                    {missions.length}
                                </h3>
                            </div>
                        </section>

                        <section className="rounded-xl border bg-white p-6 shadow-sm">
                            <div className="mb-5 flex items-center gap-3">
                                <Users className="text-blue-700" size={23} />
                                <h3 className="text-lg font-bold text-slate-900">
                                    Team Information
                                </h3>
                            </div>

                            {team ? (
                                <div className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                                    <div>
                                        <p className="text-slate-500">Team Name</p>
                                        <p className="mt-1 font-semibold text-slate-800">
                                            {team.name}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-slate-500">Team Code</p>
                                        <p className="mt-1 font-semibold text-slate-800">
                                            {team.team_code || "Not assigned"}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-slate-500">Specialization</p>
                                        <p className="mt-1 font-semibold text-slate-800">
                                            {team.specialization || "Not specified"}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-slate-500">Team Status</p>
                                        <p className="mt-1 font-semibold text-slate-800">
                                            {team.status || "Not available"}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-slate-500">Team ID</p>
                                        <p className="mt-1 font-semibold text-slate-800">
                                            {team.id}
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <p className="text-sm text-amber-700">
                                    This account is not currently assigned to a rescue team.
                                    Contact an administrator.
                                </p>
                            )}
                        </section>

                        <section className="rounded-xl border bg-white p-6 shadow-sm">
                            <div className="mb-5 flex items-center gap-3">
                                <Truck className="text-blue-700" size={23} />
                                <div>
                                    <h3 className="text-lg font-bold text-slate-900">
                                        Assigned Missions
                                    </h3>
                                    <p className="text-sm text-slate-500">
                                        Missions assigned to your rescue team.
                                    </p>
                                </div>
                            </div>

                            {missions.length === 0 ? (
                                <p className="rounded-lg bg-slate-50 p-5 text-sm text-slate-500">
                                    No missions are currently assigned to your team.
                                </p>
                            ) : (
                                <div className="space-y-4">
                                    {missions.map((mission) => (
                                        <article
                                            key={mission.id}
                                            className="rounded-xl border border-slate-200 p-5"
                                        >
                                            <div className="flex flex-wrap items-start justify-between gap-3">
                                                <div>
                                                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                                        Mission #{mission.id}
                                                    </p>
                                                    <h4 className="mt-1 text-lg font-bold text-slate-900">
                                                        {mission.title}
                                                    </h4>
                                                </div>

                                                <span
                                                    className={`rounded-full px-3 py-1 text-xs font-bold ${statusStyles[mission.status] ||
                                                        "bg-slate-100 text-slate-700"
                                                        }`}
                                                >
                                                    {mission.status}
                                                </span>
                                            </div>

                                            <p className="mt-3 text-sm text-slate-600">
                                                {mission.instructions ||
                                                    "No mission instructions provided."}
                                            </p>

                                            <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-500">
                                                <span>
                                                    Incident: #{mission.incident_id}
                                                </span>
                                                <span>
                                                    Priority: {mission.priority || "Not specified"}
                                                </span>
                                                <span>
                                                    Assigned: {formatDate(mission.assigned_at)}
                                                </span>
                                            </div>

                                            {nextStatuses[mission.status]?.length > 0 && (
                                                <div className="mt-5 flex flex-wrap gap-2">
                                                    {nextStatuses[mission.status].map(
                                                        (nextStatus) => (
                                                            <button
                                                                key={nextStatus}
                                                                type="button"
                                                                disabled={
                                                                    updatingMission === mission.id
                                                                }
                                                                onClick={() =>
                                                                    handleMissionStatus(
                                                                        mission.id,
                                                                        nextStatus
                                                                    )
                                                                }
                                                                className={`rounded-lg px-4 py-2 text-xs font-bold text-white disabled:opacity-50 ${nextStatus === "CANCELLED"
                                                                        ? "bg-red-600 hover:bg-red-700"
                                                                        : "bg-blue-700 hover:bg-blue-800"
                                                                    }`}
                                                            >
                                                                {updatingMission === mission.id
                                                                    ? "Updating..."
                                                                    : nextStatus.replace("_", " ")}
                                                            </button>
                                                        )
                                                    )}
                                                </div>
                                            )}
                                        </article>
                                    ))}
                                </div>
                            )}
                        </section>

                        <section className="rounded-xl border bg-white p-6 shadow-sm">
                            <div className="mb-4 flex items-center gap-3">
                                <MapPin className="text-blue-700" size={23} />
                                <div>
                                    <h3 className="text-lg font-bold text-slate-900">
                                        Simulated Team Location
                                    </h3>
                                    <p className="text-sm text-slate-500">
                                        Manually submit fictional coordinates for demonstration.
                                    </p>
                                </div>
                            </div>

                            <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                                Demo only: these coordinates are simulated.
                                They do not represent live GPS tracking or a real rescue team's location.
                            </div>

                            <form
                                onSubmit={handleLocationSubmit}
                                className="grid gap-4 sm:grid-cols-2"
                            >
                                <label className="text-sm font-medium text-slate-700">
                                    Latitude
                                    <input
                                        type="number"
                                        step="any"
                                        min="-90"
                                        max="90"
                                        required
                                        value={latitude}
                                        onChange={(event) =>
                                            setLatitude(event.target.value)
                                        }
                                        className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-600"
                                    />
                                </label>

                                <label className="text-sm font-medium text-slate-700">
                                    Longitude
                                    <input
                                        type="number"
                                        step="any"
                                        min="-180"
                                        max="180"
                                        required
                                        value={longitude}
                                        onChange={(event) =>
                                            setLongitude(event.target.value)
                                        }
                                        className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-600"
                                    />
                                </label>

                                <div className="sm:col-span-2">
                                    <button
                                        type="submit"
                                        disabled={locationLoading || !team}
                                        className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                                    >
                                        {locationLoading
                                            ? "Submitting..."
                                            : "Submit Simulated Location"}
                                    </button>
                                </div>
                            </form>

                            {locationMessage && (
                                <p className="mt-4 text-sm text-slate-700">
                                    {locationMessage}
                                </p>
                            )}

                            {latestLocation && (
                                <div className="mt-4 rounded-lg bg-green-50 p-4 text-sm text-green-800">
                                    <p className="font-semibold">
                                        Latest submitted simulated location
                                    </p>
                                    <p className="mt-2">
                                        Latitude: {latestLocation.latitude}
                                    </p>
                                    <p>
                                        Longitude: {latestLocation.longitude}
                                    </p>
                                    <p className="mt-1 text-xs">
                                        Recorded: {formatDate(latestLocation.recorded_at)}
                                    </p>
                                </div>
                            )}
                        </section>

                        <section className="rounded-xl border bg-white p-5 shadow-sm">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <Clock className="text-blue-700" size={22} />
                                    <div>
                                        <h3 className="font-bold text-slate-900">
                                            Rescue Operations
                                        </h3>
                                        <p className="text-sm text-slate-500">
                                            View available incident information and timelines.
                                        </p>
                                    </div>
                                </div>

                                <Link
                                    to="/rescue/incidents"
                                    className="font-semibold text-blue-700 hover:underline"
                                >
                                    Open Incidents →
                                </Link>
                            </div>
                        </section>
                    </>
                )}

                <footer className="py-4 text-center text-xs text-slate-500">
                    RescueNet • Simulated Disaster Management Platform
                </footer>
            </main>
        </div>
    );
}
