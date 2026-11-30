
import { useCallback, useEffect, useState } from "react";
import {
    Activity,
    Users,
    ClipboardList,
    MapPin,
    RefreshCw,
    Clock,
    ShieldCheck,
    AlertCircle,
} from "lucide-react";

import rescueService from "../../services/rescueService";

const missionStatusStyles = {
    ASSIGNED: "bg-blue-100 text-blue-700",
    ACCEPTED: "bg-cyan-100 text-cyan-700",
    IN_PROGRESS: "bg-purple-100 text-purple-700",
    COMPLETED: "bg-green-100 text-green-700",
    CANCELLED: "bg-red-100 text-red-700",
};

const teamStatusStyles = {
    AVAILABLE: "bg-green-100 text-green-700",
    DEPLOYED: "bg-orange-100 text-orange-700",
    OFFLINE: "bg-slate-200 text-slate-700",
};

const priorityStyles = {
    LOW: "bg-slate-100 text-slate-700",
    MEDIUM: "bg-yellow-100 text-yellow-700",
    HIGH: "bg-orange-100 text-orange-700",
    CRITICAL: "bg-red-100 text-red-700",
};

function StatusBadge({ value, styles }) {
    const style = styles[value] || "bg-slate-100 text-slate-700";

    return (
        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${style}`}>
            {value?.replaceAll("_", " ") || "UNKNOWN"}
        </span>
    );
}

function formatDate(value) {
    if (!value) return "Not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Not available";
    }

    return date.toLocaleString();
}

function StatCard({ title, value, icon: Icon, color }) {
    return (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                    {title}
                </p>

                <div className={`rounded-lg p-3 ${color}`}>
                    <Icon size={21} />
                </div>
            </div>

            <p className="mt-3 text-3xl font-bold text-slate-900">
                {value}
            </p>
        </div>
    );
}

export default function RescueManagementPage() {
    const [teams, setTeams] = useState([]);
    const [missions, setMissions] = useState([]);

    const [selectedTeamId, setSelectedTeamId] = useState("");

    const [latestLocation, setLatestLocation] = useState(null);
    const [locationHistory, setLocationHistory] = useState([]);

    const [loading, setLoading] = useState(true);
    const [locationLoading, setLocationLoading] = useState(false);
    const [error, setError] = useState("");
    const [locationError, setLocationError] = useState("");

    // Load all teams and missions
    const loadManagementData = useCallback(async () => {
        try {
            setError("");
            setLoading(true);

            const [teamData, missionData] = await Promise.all([
                rescueService.getTeams(),
                rescueService.getMissions(),
            ]);

            setTeams(teamData);
            setMissions(missionData);

            setSelectedTeamId((currentId) => {
                const stillExists = teamData.some(
                    (team) => String(team.id) === String(currentId)
                );

                if (stillExists) return currentId;

                return teamData.length > 0
                    ? String(teamData[0].id)
                    : "";
            });
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to load rescue management information."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    // Load selected team's simulated location
    const loadTeamLocation = useCallback(async (teamId) => {
        if (!teamId) {
            setLatestLocation(null);
            setLocationHistory([]);
            return;
        }

        try {
            setLocationError("");
            setLocationLoading(true);

            const [latest, history] = await Promise.all([
                rescueService.getLatestTeamLocation(teamId),
                rescueService.getTeamLocationHistory(teamId),
            ]);

            setLatestLocation(latest);
            setLocationHistory(history);
        } catch (err) {
            setLatestLocation(null);
            setLocationHistory([]);

            setLocationError(
                err.response?.data?.detail ||
                "Unable to load simulated team location."
            );
        } finally {
            setLocationLoading(false);
        }
    }, []);

    useEffect(() => {
        loadManagementData();
    }, [loadManagementData]);

    useEffect(() => {
        loadTeamLocation(selectedTeamId);
    }, [selectedTeamId, loadTeamLocation]);

    const selectedTeam = teams.find(
        (team) => String(team.id) === String(selectedTeamId)
    );

    const activeMissions = missions.filter(
        (mission) =>
            ["ASSIGNED", "ACCEPTED", "IN_PROGRESS"].includes(
                mission.status
            )
    ).length;

    const completedMissions = missions.filter(
        (mission) => mission.status === "COMPLETED"
    ).length;

    if (loading) {
        return (
            <div className="flex items-center gap-3 p-8 text-slate-600">
                <RefreshCw className="animate-spin" size={20} />
                Loading Rescue Management...
            </div>
        );
    }

    return (
        <div className="space-y-6">

            {/* PAGE HEADER */}

            <section className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">
                        Rescue Management
                    </h1>

                    <p className="mt-1 text-sm text-slate-600">
                        Monitor rescue teams, assigned missions and simulated locations.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={loadManagementData}
                    disabled={loading}
                    className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                    <RefreshCw size={16} />
                    Refresh Data
                </button>
            </section>

            {/* ERROR MESSAGE */}

            {error && (
                <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    <AlertCircle size={20} />
                    {error}
                </div>
            )}

            {/* STATISTICS */}

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                    title="Total Rescue Teams"
                    value={teams.length}
                    icon={Users}
                    color="bg-blue-100 text-blue-700"
                />

                <StatCard
                    title="Total Missions"
                    value={missions.length}
                    icon={ClipboardList}
                    color="bg-purple-100 text-purple-700"
                />

                <StatCard
                    title="Active Missions"
                    value={activeMissions}
                    icon={Activity}
                    color="bg-orange-100 text-orange-700"
                />

                <StatCard
                    title="Completed Missions"
                    value={completedMissions}
                    icon={ShieldCheck}
                    color="bg-green-100 text-green-700"
                />
            </section>

            {/* RESCUE TEAMS */}

            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-5 flex items-center gap-2">
                    <Users className="text-blue-600" size={21} />

                    <h2 className="text-lg font-semibold text-slate-900">
                        Registered Rescue Teams
                    </h2>
                </div>

                {teams.length === 0 ? (
                    <p className="text-sm text-slate-500">
                        No rescue teams are currently registered.
                    </p>
                ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {teams.map((team) => (
                            <article
                                key={team.id}
                                className={`rounded-lg border p-4 ${String(team.id) === String(selectedTeamId)
                                        ? "border-blue-500 bg-blue-50/40"
                                        : "border-slate-200"
                                    }`}
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <h3 className="font-semibold text-slate-900">
                                            {team.name}
                                        </h3>

                                        <p className="mt-1 text-xs text-slate-500">
                                            Team ID: {team.id}
                                        </p>
                                    </div>

                                    <StatusBadge
                                        value={team.status}
                                        styles={teamStatusStyles}
                                    />
                                </div>

                                <div className="mt-4 space-y-2 text-sm text-slate-600">
                                    <p>
                                        <span className="font-medium">Code:</span>{" "}
                                        {team.team_code || "Not assigned"}
                                    </p>

                                    <p>
                                        <span className="font-medium">Specialization:</span>{" "}
                                        {team.specialization || "Not specified"}
                                    </p>

                                    <p>
                                        <span className="font-medium">Created:</span>{" "}
                                        {formatDate(team.created_at)}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setSelectedTeamId(String(team.id))}
                                    className="mt-4 w-full rounded-lg border border-blue-200 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50"
                                >
                                    View Team Location
                                </button>
                            </article>
                        ))}
                    </div>
                )}
            </section>

            {/* MISSION MANAGEMENT OVERVIEW */}

            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-5 flex items-center gap-2">
                    <ClipboardList className="text-purple-600" size={21} />

                    <h2 className="text-lg font-semibold text-slate-900">
                        Rescue Mission Overview
                    </h2>
                </div>

                {missions.length === 0 ? (
                    <p className="text-sm text-slate-500">
                        No rescue missions are currently available.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[750px] text-left text-sm">
                            <thead>
                                <tr className="border-b bg-slate-50 text-xs uppercase text-slate-500">
                                    <th className="p-3">Mission</th>
                                    <th className="p-3">Incident</th>
                                    <th className="p-3">Team</th>
                                    <th className="p-3">Priority</th>
                                    <th className="p-3">Status</th>
                                    <th className="p-3">Assigned</th>
                                </tr>
                            </thead>

                            <tbody>
                                {missions.map((mission) => {
                                    const assignedTeam = teams.find(
                                        (team) => team.id === mission.team_id
                                    );

                                    return (
                                        <tr
                                            key={mission.id}
                                            className="border-b last:border-0 hover:bg-slate-50"
                                        >
                                            <td className="p-3">
                                                <p className="font-medium text-slate-900">
                                                    {mission.title}
                                                </p>
                                                <p className="mt-1 text-xs text-slate-500">
                                                    Mission #{mission.id}
                                                </p>
                                            </td>

                                            <td className="p-3">
                                                #{mission.incident_id}
                                            </td>

                                            <td className="p-3">
                                                {assignedTeam?.name ||
                                                    `Team #${mission.team_id ?? "N/A"}`}
                                            </td>

                                            <td className="p-3">
                                                <StatusBadge
                                                    value={mission.priority}
                                                    styles={priorityStyles}
                                                />
                                            </td>

                                            <td className="p-3">
                                                <StatusBadge
                                                    value={mission.status}
                                                    styles={missionStatusStyles}
                                                />
                                            </td>

                                            <td className="p-3 text-xs text-slate-500">
                                                {formatDate(mission.assigned_at)}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {/* SIMULATED TEAM LOCATION */}

            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <MapPin className="text-red-600" size={21} />

                        <h2 className="text-lg font-semibold text-slate-900">
                            Simulated Team Location
                        </h2>
                    </div>

                    <select
                        value={selectedTeamId}
                        onChange={(event) => setSelectedTeamId(event.target.value)}
                        className="max-w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                        {teams.map((team) => (
                            <option key={team.id} value={team.id}>
                                {team.name}
                            </option>
                        ))}
                    </select>
                </div>

                {locationLoading ? (
                    <p className="text-sm text-slate-500">
                        Loading simulated location...
                    </p>
                ) : locationError ? (
                    <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                        {locationError}
                    </p>
                ) : !selectedTeam ? (
                    <p className="text-sm text-slate-500">
                        Select a rescue team to view its location.
                    </p>
                ) : !latestLocation ? (
                    <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                        No simulated location has been recorded for this team.
                    </p>
                ) : (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                        <h3 className="font-semibold text-slate-900">
                            {selectedTeam.name}
                        </h3>

                        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <div>
                                <p className="text-xs text-slate-500">
                                    Latitude
                                </p>
                                <p className="mt-1 font-semibold text-slate-900">
                                    {latestLocation.latitude}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs text-slate-500">
                                    Longitude
                                </p>
                                <p className="mt-1 font-semibold text-slate-900">
                                    {latestLocation.longitude}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs text-slate-500">
                                    Recorded At
                                </p>
                                <p className="mt-1 text-sm font-semibold text-slate-900">
                                    {formatDate(latestLocation.recorded_at)}
                                </p>
                            </div>
                        </div>

                        <div className="mt-4 flex items-center gap-2 text-xs font-medium text-green-700">
                            <ShieldCheck size={16} />
                            {latestLocation.is_simulated
                                ? "Simulated location data"
                                : "Location data not marked as simulated"}
                        </div>
                    </div>
                )}

                {/* LOCATION HISTORY */}

                <div className="mt-6">
                    <div className="mb-3 flex items-center gap-2">
                        <Clock className="text-slate-500" size={18} />

                        <h3 className="font-semibold text-slate-900">
                            Location History
                        </h3>
                    </div>

                    {locationLoading ? (
                        <p className="text-sm text-slate-500">
                            Loading location history...
                        </p>
                    ) : locationHistory.length === 0 ? (
                        <p className="text-sm text-slate-500">
                            No location history available.
                        </p>
                    ) : (
                        <div className="space-y-3">
                            {locationHistory.map((location) => (
                                <div
                                    key={location.id}
                                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"
                                >
                                    <div>
                                        <p className="text-sm font-medium text-slate-800">
                                            {location.latitude}, {location.longitude}
                                        </p>

                                        <p className="mt-1 text-xs text-slate-500">
                                            {formatDate(location.recorded_at)}
                                        </p>
                                    </div>

                                    <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                                        {location.is_simulated
                                            ? "SIMULATED"
                                            : "NOT SIMULATED"}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {/* DATA DISCLAIMER */}

            <p className="text-xs text-slate-500">
                Rescue team locations are simulated records submitted through
                the RescueNet demonstration system. They do not represent
                verified live GPS tracking or real emergency dispatch.
            </p>

        </div>
    );
}
