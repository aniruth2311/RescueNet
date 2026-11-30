
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import incidentService from "../services/incidentService";

export default function IncidentDetailsPage({ role }) {
    const { incidentId } = useParams();

    const [incident, setIncident] = useState(null);
    const [updates, setUpdates] = useState([]);
    const [history, setHistory] = useState([]);
    const [media, setMedia] = useState([]);

    const [selectedFile, setSelectedFile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const loadDetails = async () => {
        try {
            setError("");

            const [incidentData, updateData, historyData, mediaData] =
                await Promise.all([
                    incidentService.getIncident(incidentId),
                    incidentService.getUpdates(incidentId),
                    incidentService.getHistory(incidentId),
                    incidentService.getMedia(incidentId),
                ]);

            setIncident(incidentData);
            setUpdates(updateData);
            setHistory(historyData);
            setMedia(mediaData);
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to load incident details."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDetails();
    }, [incidentId]);

    const handleUpload = async (event) => {
        event.preventDefault();

        if (!selectedFile) {
            setError("Please select a file first.");
            return;
        }

        if (selectedFile.size > 5 * 1024 * 1024) {
            setError("File size must not exceed 5 MB.");
            return;
        }

        setUploading(true);
        setError("");
        setMessage("");

        try {
            await incidentService.uploadMedia(incidentId, selectedFile);

            setSelectedFile(null);
            event.target.reset();

            setMessage("Attachment uploaded successfully.");
            await loadDetails();
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to upload attachment."
            );
        } finally {
            setUploading(false);
        }
    };

    const handleDownload = async (mediaItem) => {
        try {
            setError("");

            const blob = await incidentService.downloadMedia(mediaItem.id);
            const downloadUrl = window.URL.createObjectURL(blob);

            const link = document.createElement("a");
            link.href = downloadUrl;
            link.download = `incident-${incidentId}-media-${mediaItem.id}`;
            document.body.appendChild(link);
            link.click();
            link.remove();

            window.URL.revokeObjectURL(downloadUrl);
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to download attachment."
            );
        }
    };

    const handleDelete = async (mediaId) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this attachment?"
        );

        if (!confirmed) return;

        try {
            setError("");
            await incidentService.deleteMedia(mediaId);

            setMessage("Attachment deleted successfully.");
            await loadDetails();
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to delete attachment."
            );
        }
    };

    if (loading) {
        return <div className="p-6">Loading incident details...</div>;
    }

    if (!incident) {
        return (
            <div className="space-y-4 p-6">
                <p className="text-red-600">
                    {error || "Incident not found or access denied."}
                </p>
                <button
                    onClick={() => window.history.back()}
                    className="rounded-lg border px-4 py-2"
                >
                    Go Back
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">
                        Incident #{incident.id}
                    </h1>
                    <p className="mt-1 text-sm text-slate-600">
                        Complete incident information and activity timeline
                    </p>
                </div>

                <Link
                    to={
                        role === "ADMIN"
                            ? "/admin/incidents"
                            : role === "RESCUE_TEAM"
                                ? "/rescue/incidents"
                                : "/user/incidents"
                    }
                    className="rounded-lg border px-4 py-2 text-sm hover:bg-slate-50"
                >
                    Back to Incidents
                </Link>
            </div>

            {message && (
                <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
                    {message}
                </p>
            )}

            {error && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    {error}
                </p>
            )}

            <section className="rounded-xl border bg-white p-6">
                <h2 className="mb-4 text-lg font-semibold">
                    Incident Information
                </h2>

                <div className="grid gap-4 md:grid-cols-2">
                    <div>
                        <p className="text-sm text-slate-500">Title</p>
                        <p className="font-medium">{incident.title}</p>
                    </div>

                    <div>
                        <p className="text-sm text-slate-500">Disaster Type ID</p>
                        <p className="font-medium">{incident.disaster_type_id}</p>
                    </div>

                    <div>
                        <p className="text-sm text-slate-500">Severity</p>
                        <p className="font-medium">{incident.severity}</p>
                    </div>

                    <div>
                        <p className="text-sm text-slate-500">Status</p>
                        <p className="font-medium">{incident.status}</p>
                    </div>

                    <div>
                        <p className="text-sm text-slate-500">Reported By</p>
                        <p className="font-medium">
                            {incident.reported_by ?? "Not available"}
                        </p>
                    </div>

                    <div>
                        <p className="text-sm text-slate-500">Simulated Report</p>
                        <p className="font-medium">
                            {incident.is_simulated ? "Yes" : "No"}
                        </p>
                    </div>

                    <div>
                        <p className="text-sm text-slate-500">Latitude</p>
                        <p className="font-medium">
                            {incident.latitude ?? "Not provided"}
                        </p>
                    </div>

                    <div>
                        <p className="text-sm text-slate-500">Longitude</p>
                        <p className="font-medium">
                            {incident.longitude ?? "Not provided"}
                        </p>
                    </div>
                </div>

                <div className="mt-4">
                    <p className="text-sm text-slate-500">Description</p>
                    <p className="mt-1 whitespace-pre-wrap">
                        {incident.description || "No description provided."}
                    </p>
                </div>

                <div className="mt-4">
                    <p className="text-sm text-slate-500">Location</p>
                    <p className="mt-1">
                        {incident.location_description || "Not specified"}
                    </p>
                </div>

                <p className="mt-4 text-xs text-slate-500">
                    Created:{" "}
                    {incident.created_at
                        ? new Date(incident.created_at).toLocaleString()
                        : "Not available"}
                </p>
            </section>

            <section className="rounded-xl border bg-white p-6">
                <h2 className="mb-4 text-lg font-semibold">
                    Incident Activity Timeline
                </h2>

                {updates.length === 0 ? (
                    <p className="text-sm text-slate-500">
                        No incident updates available.
                    </p>
                ) : (
                    <div className="space-y-4">
                        {updates.map((item) => (
                            <div
                                key={item.id}
                                className="border-l-2 border-blue-500 pl-4"
                            >
                                <p className="font-medium">{item.message}</p>
                                <p className="mt-1 text-xs text-slate-500">
                                    Status: {item.status || "Not specified"}
                                </p>
                                <p className="text-xs text-slate-500">
                                    {item.created_at
                                        ? new Date(item.created_at).toLocaleString()
                                        : ""}
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            <section className="rounded-xl border bg-white p-6">
                <h2 className="mb-4 text-lg font-semibold">
                    Status History
                </h2>

                {history.length === 0 ? (
                    <p className="text-sm text-slate-500">
                        No status history available.
                    </p>
                ) : (
                    <div className="space-y-4">
                        {history.map((item) => (
                            <div
                                key={item.id}
                                className="rounded-lg border p-4"
                            >
                                <p className="font-medium">
                                    {item.old_status || "New"} → {item.new_status}
                                </p>

                                <p className="mt-1 text-sm text-slate-600">
                                    {item.remarks || "No remarks provided."}
                                </p>

                                <p className="mt-2 text-xs text-slate-500">
                                    Changed by: {item.changed_by ?? "Unknown"} |{" "}
                                    {item.created_at
                                        ? new Date(item.created_at).toLocaleString()
                                        : ""}
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            <section className="rounded-xl border bg-white p-6">
                <h2 className="mb-4 text-lg font-semibold">
                    Incident Attachments
                </h2>

                <form onSubmit={handleUpload} className="space-y-3">
                    <label className="block text-sm font-medium">
                        Upload photograph or PDF
                    </label>

                    <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,.pdf"
                        onChange={(event) =>
                            setSelectedFile(event.target.files?.[0] || null)
                        }
                        className="block w-full rounded-lg border p-3 text-sm"
                    />

                    <p className="text-xs text-slate-500">
                        Accepted: JPG, JPEG, PNG, WebP and PDF. Maximum size: 5 MB.
                    </p>

                    <button
                        type="submit"
                        disabled={uploading || !selectedFile}
                        className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white disabled:opacity-50"
                    >
                        {uploading ? "Uploading..." : "Upload Attachment"}
                    </button>
                </form>

                <div className="mt-6 space-y-3">
                    <h3 className="font-medium">Uploaded Files</h3>

                    {media.length === 0 ? (
                        <p className="text-sm text-slate-500">
                            No attachments uploaded.
                        </p>
                    ) : (
                        media.map((item) => (
                            <div
                                key={item.id}
                                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
                            >
                                <div>
                                    <p className="text-sm font-medium">
                                        Attachment #{item.id}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        {item.file_type}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        {item.uploaded_at
                                            ? new Date(item.uploaded_at).toLocaleString()
                                            : ""}
                                    </p>
                                </div>

                                <div className="flex gap-2">
                                    <button
                                        onClick={() => handleDownload(item)}
                                        className="rounded-lg border px-3 py-2 text-sm hover:bg-slate-50"
                                    >
                                        Download
                                    </button>

                                    {role === "ADMIN" && (
                                        <button
                                            onClick={() => handleDelete(item.id)}
                                            className="rounded-lg bg-red-600 px-3 py-2 text-sm text-white"
                                        >
                                            Delete
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </section>
        </div>
    );
}
