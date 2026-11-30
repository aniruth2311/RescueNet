
import { useEffect, useState } from "react";
import incidentService from "../../services/incidentService";
import { Link } from "react-router-dom";

export default function RescueIncidentsPage() {
    const [incidents, setIncidents] = useState([]);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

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

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold">
                    Rescue Team Incidents
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                    View verified and active simulated incidents.
                </p>
            </div>

            {error && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    {error}
                </p>
            )}

            <section className="rounded-xl border bg-white p-5">
                <div className="mb-4 flex justify-between">
                    <h2 className="font-semibold">
                        Available Incidents
                    </h2>

                    <button
                        type="button"
                        onClick={loadIncidents}
                        className="rounded-lg border px-3 py-2 text-sm"
                    >
                        Refresh
                    </button>
                </div>

                {loading ? (
                    <p>Loading incidents...</p>
                ) : incidents.length === 0 ? (
                    <p className="text-sm text-slate-500">
                        No eligible incidents are currently available.
                    </p>
                ) : (
                    <div className="space-y-4">
                        {incidents.map((incident) => (
                            <article
                                key={incident.id}
                                className="rounded-lg border p-4"
                            >
                                <h3 className="font-semibold">
                                    #{incident.id} – {incident.title}
                                </h3>

                                <p className="mt-2 text-sm text-slate-600">
                                    {incident.description ||
                                        "No description provided."}
                                </p>

                                <div className="mt-3 flex flex-wrap gap-4 text-sm">
                                    <span>
                                        Severity: {incident.severity}
                                    </span>

                                    <span>
                                        Status: {incident.status}
                                    </span>

                                    <span>
                                        Type ID: {incident.disaster_type_id}
                                    </span>
                                </div>

                                <p className="mt-2 text-sm text-slate-500">
                                    {incident.location_description ||
                                        "Location not specified"}
                                </p>

                                <Link
                                    to={`/rescue/incidents/${incident.id}`}
                                    className="mt-3 inline-block text-sm text-blue-700 underline"
                                >
                                    View Details and Timeline
                                </Link>
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
