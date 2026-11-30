
import { useEffect, useState } from "react";
import incidentService from "../../services/incidentService";
import { Link } from "react-router-dom";

const initialForm = {
    disaster_type_id: "1",
    title: "",
    description: "",
    severity: "MEDIUM",
    latitude: "",
    longitude: "",
    location_description: "",
};

export default function IncidentsPage() {
    const [incidents, setIncidents] = useState([]);
    const [form, setForm] = useState(initialForm);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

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

    const handleChange = (event) => {
        setForm({
            ...form,
            [event.target.name]: event.target.value,
        });
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        setSubmitting(true);
        setError("");
        setMessage("");

        try {
            const payload = {
                disaster_type_id: Number(form.disaster_type_id),
                title: form.title.trim(),
                description: form.description.trim(),
                severity: form.severity,
                latitude: form.latitude
                    ? Number(form.latitude)
                    : null,
                longitude: form.longitude
                    ? Number(form.longitude)
                    : null,
                location_description:
                    form.location_description.trim() || null,
            };

            await incidentService.createIncident(payload);

            setMessage(
                "Simulated incident report submitted successfully."
            );

            setForm(initialForm);
            await loadIncidents();

        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to submit incident report."
            );
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="space-y-6">

            {/* PAGE HEADER */}

            <div>
                <h1 className="text-2xl font-bold text-slate-900">
                    Emergency Incidents
                </h1>

                <p className="mt-1 text-sm text-slate-600">
                    Submit and track simulated emergency reports.
                </p>
            </div>


            {/* REPORT INCIDENT FORM */}

            <section className="rounded-xl border border-slate-200 bg-white p-6">

                <h2 className="mb-4 text-lg font-semibold">
                    Report an Emergency
                </h2>

                {message && (
                    <p className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
                        {message}
                    </p>
                )}

                {error && (
                    <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                        {error}
                    </p>
                )}

                <form
                    onSubmit={handleSubmit}
                    className="space-y-4"
                >

                    {/* DISASTER TYPE */}

                    <div>
                        <label className="mb-1 block text-sm font-medium">
                            Disaster Type
                        </label>

                        <select
                            name="disaster_type_id"
                            value={form.disaster_type_id}
                            onChange={handleChange}
                            className="w-full rounded-lg border p-3"
                        >
                            <option value="1">Flood</option>
                            <option value="2">Earthquake</option>
                            <option value="3">Cyclone</option>
                            <option value="4">Wildfire</option>
                            <option value="5">Landslide</option>
                            <option value="6">Industrial Accident</option>
                            <option value="7">Building Collapse</option>
                        </select>
                    </div>


                    {/* INCIDENT TITLE */}

                    <div>
                        <label className="mb-1 block text-sm font-medium">
                            Incident Title
                        </label>

                        <input
                            name="title"
                            value={form.title}
                            onChange={handleChange}
                            required
                            maxLength={200}
                            className="w-full rounded-lg border p-3"
                            placeholder="Enter incident title"
                        />
                    </div>


                    {/* DESCRIPTION */}

                    <div>
                        <label className="mb-1 block text-sm font-medium">
                            Description
                        </label>

                        <textarea
                            name="description"
                            value={form.description}
                            onChange={handleChange}
                            rows={4}
                            className="w-full rounded-lg border p-3"
                            placeholder="Describe the simulated incident"
                        />
                    </div>


                    {/* SEVERITY */}

                    <div>
                        <label className="mb-1 block text-sm font-medium">
                            Severity
                        </label>

                        <select
                            name="severity"
                            value={form.severity}
                            onChange={handleChange}
                            className="w-full rounded-lg border p-3"
                        >
                            <option value="LOW">Low</option>
                            <option value="MEDIUM">Medium</option>
                            <option value="HIGH">High</option>
                            <option value="CRITICAL">Critical</option>
                        </select>
                    </div>


                    {/* LOCATION COORDINATES */}

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                        <div>
                            <label className="mb-1 block text-sm font-medium">
                                Latitude (optional)
                            </label>

                            <input
                                type="number"
                                step="any"
                                name="latitude"
                                value={form.latitude}
                                onChange={handleChange}
                                className="w-full rounded-lg border p-3"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">
                                Longitude (optional)
                            </label>

                            <input
                                type="number"
                                step="any"
                                name="longitude"
                                value={form.longitude}
                                onChange={handleChange}
                                className="w-full rounded-lg border p-3"
                            />
                        </div>

                    </div>


                    {/* LOCATION DESCRIPTION */}

                    <div>
                        <label className="mb-1 block text-sm font-medium">
                            Location Description
                        </label>

                        <input
                            name="location_description"
                            value={form.location_description}
                            onChange={handleChange}
                            className="w-full rounded-lg border p-3"
                            placeholder="Example: Virtual Chennai test area"
                        />
                    </div>


                    {/* SUBMIT BUTTON */}

                    <button
                        type="submit"
                        disabled={submitting}
                        className="rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                        {submitting
                            ? "Submitting..."
                            : "Submit Incident"}
                    </button>

                </form>
            </section>


            {/* MY INCIDENT REPORTS */}

            <section className="rounded-xl border border-slate-200 bg-white p-6">

                <div className="mb-4 flex items-center justify-between">

                    <h2 className="text-lg font-semibold">
                        My Incident Reports
                    </h2>

                    <button
                        type="button"
                        onClick={loadIncidents}
                        className="rounded-lg border px-3 py-2 text-sm hover:bg-slate-50"
                    >
                        Refresh
                    </button>

                </div>


                {loading ? (

                    <p>Loading incidents...</p>

                ) : incidents.length === 0 ? (

                    <p className="text-sm text-slate-500">
                        No incident reports found.
                    </p>

                ) : (

                    <div className="overflow-x-auto">

                        <table className="w-full text-left text-sm">

                            <thead>
                                <tr className="border-b bg-slate-50">
                                    <th className="p-3">ID</th>
                                    <th className="p-3">Title</th>
                                    <th className="p-3">Severity</th>
                                    <th className="p-3">Status</th>
                                    <th className="p-3">Created</th>
                                    <th className="p-3">Actions</th>
                                </tr>
                            </thead>

                            <tbody>

                                {incidents.map((incident) => (

                                    <tr
                                        key={incident.id}
                                        className="border-b"
                                    >

                                        <td className="p-3">
                                            {incident.id}
                                        </td>

                                        <td className="p-3">
                                            {incident.title}
                                        </td>

                                        <td className="p-3">
                                            {incident.severity}
                                        </td>

                                        <td className="p-3">
                                            {incident.status}
                                        </td>

                                        <td className="p-3">
                                            {incident.created_at
                                                ? new Date(
                                                    incident.created_at
                                                ).toLocaleString()
                                                : "-"}
                                        </td>

                                        {/* VIEW DETAILS LINK */}

                                        <td className="p-3">
                                            <Link
                                                to={`/user/incidents/${incident.id}`}
                                                className="text-blue-700 underline"
                                            >
                                                View Details
                                            </Link>
                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                )}

            </section>

        </div>
    );
}
