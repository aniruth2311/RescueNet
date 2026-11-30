
import { useState } from "react";
import {
    MapContainer,
    TileLayer,
    CircleMarker,
    Popup,
    ZoomControl,
    ScaleControl,
} from "react-leaflet";

import "leaflet/dist/leaflet.css";
import { Link } from "react-router-dom";

const simulatedIncidents = [
    {
        id: 101,
        title: "Simulated Flood Alert",
        type: "Flood",
        severity: "CRITICAL",
        location: "Adyar River Area",
        latitude: 13.0067,
        longitude: 80.2572,
        description: "Synthetic flood scenario for map testing.",
    },
    {
        id: 102,
        title: "Simulated Cyclone Alert",
        type: "Cyclone",
        severity: "HIGH",
        location: "Marina Beach Area",
        latitude: 13.0500,
        longitude: 80.2824,
        description: "Synthetic cyclone scenario for map testing.",
    },
    {
        id: 103,
        title: "Simulated Fire Incident",
        type: "Wildfire",
        severity: "MEDIUM",
        location: "Guindy Area",
        latitude: 13.0067,
        longitude: 80.2206,
        description: "Synthetic fire scenario for map testing.",
    },
    {
        id: 104,
        title: "Simulated Landslide Alert",
        type: "Landslide",
        severity: "LOW",
        location: "Virtual Chennai Test Zone",
        latitude: 13.0827,
        longitude: 80.1948,
        description: "Synthetic landslide scenario for map testing.",
    },
];

const severityColors = {
    CRITICAL: "#dc2626",
    HIGH: "#ea580c",
    MEDIUM: "#eab308",
    LOW: "#16a34a",
};

export default function DisasterMapPage() {
    const [selectedSeverity, setSelectedSeverity] = useState("ALL");

    const visibleIncidents = simulatedIncidents.filter((incident) => {
        return (
            selectedSeverity === "ALL" ||
            incident.severity === selectedSeverity
        );
    });

    return (
        <div className="relative z-0 isolate space-y-6">

            {/* PAGE HEADER */}
            <section>
                <h1 className="text-2xl font-bold text-slate-900">
                    Interactive Disaster Map
                </h1>

                <p className="mt-1 text-sm text-slate-600">
                    Explore simulated disaster incidents across the
                    virtual Chennai environment.
                </p>

                {/* NAVIGATION TO 3D VIRTUAL CITY */}
                <div className="mt-4 flex flex-wrap gap-3">
                    <Link
                        to="/admin/virtual-city"
                        className="inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                        Open 3D Virtual City
                    </Link>
                </div>
            </section>

            {/* SIMULATION NOTICE */}
            <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-4">
                <p className="text-sm font-semibold text-indigo-800">
                    Simulation Mode
                </p>
                <p className="mt-1 text-sm text-indigo-700">
                    All markers and incident information on this page
                    are synthetic demonstration data. They do not
                    represent verified real-world emergencies.
                </p>
            </div>

            {/* SUMMARY */}
            <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {Object.entries(severityColors).map(([severity, color]) => (
                    <div
                        key={severity}
                        className="rounded-xl border bg-white p-4 shadow-sm"
                    >
                        <div className="flex items-center gap-2">
                            <span
                                className="h-3 w-3 rounded-full"
                                style={{ backgroundColor: color }}
                            />
                            <p className="text-sm text-slate-600">
                                {severity}
                            </p>
                        </div>

                        <p className="mt-2 text-2xl font-bold text-slate-900">
                            {
                                simulatedIncidents.filter(
                                    (incident) =>
                                        incident.severity === severity
                                ).length
                            }
                        </p>
                    </div>
                ))}
            </section>

            {/* MAP FILTER */}
            <section className="rounded-xl border bg-white p-4 shadow-sm">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="font-semibold text-slate-900">
                            Chennai Disaster Map
                        </h2>
                        <p className="text-xs text-slate-500">
                            Select a marker to view its simulated details.
                        </p>
                    </div>

                    <select
                        value={selectedSeverity}
                        onChange={(event) =>
                            setSelectedSeverity(event.target.value)
                        }
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    >
                        <option value="ALL">All Severities</option>
                        <option value="CRITICAL">Critical</option>
                        <option value="HIGH">High</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="LOW">Low</option>
                    </select>
                </div>

                {/* MAP */}
                <div className="relative z-0 isolate h-[420px] overflow-hidden rounded-lg border sm:h-[560px]">
                    <MapContainer
                        center={[13.0475, 80.2209]}
                        zoom={12}
                        scrollWheelZoom={true}
                        zoomControl={false}
                        className="h-full w-full"
                    >
                        <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />

                        <ZoomControl position="topright" />
                        <ScaleControl position="bottomleft" />

                        {visibleIncidents.map((incident) => (
                            <CircleMarker
                                key={incident.id}
                                center={[
                                    incident.latitude,
                                    incident.longitude,
                                ]}
                                radius={
                                    incident.severity === "CRITICAL"
                                        ? 13
                                        : 10
                                }
                                pathOptions={{
                                    color: severityColors[incident.severity],
                                    fillColor: severityColors[incident.severity],
                                    fillOpacity: 0.75,
                                    weight: 2,
                                }}
                            >
                                <Popup>
                                    <div className="min-w-[180px] space-y-2">
                                        <strong>
                                            {incident.title}
                                        </strong>

                                        <p>
                                            <b>Incident ID:</b> {incident.id}
                                        </p>

                                        <p>
                                            <b>Type:</b> {incident.type}
                                        </p>

                                        <p>
                                            <b>Severity:</b> {incident.severity}
                                        </p>

                                        <p>
                                            <b>Location:</b> {incident.location}
                                        </p>

                                        <p>{incident.description}</p>

                                        <p className="text-xs font-semibold text-indigo-700">
                                            SIMULATED DATA
                                        </p>
                                    </div>
                                </Popup>
                            </CircleMarker>
                        ))}
                    </MapContainer>
                </div>

                <p className="mt-3 text-xs text-slate-500">
                    Map tiles are provided by OpenStreetMap and require
                    an internet connection. Incident markers are stored
                    locally in this demonstration component.
                </p>
            </section>

            {/* INCIDENT LIST */}
            <section className="rounded-xl border bg-white p-5 shadow-sm">
                <h2 className="mb-4 font-semibold text-slate-900">
                    Visible Simulated Incidents ({visibleIncidents.length})
                </h2>

                <div className="space-y-3">
                    {visibleIncidents.map((incident) => (
                        <div
                            key={incident.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
                        >
                            <div>
                                <p className="font-medium text-slate-900">
                                    #{incident.id} – {incident.title}
                                </p>

                                <p className="mt-1 text-xs text-slate-500">
                                    {incident.location} · {incident.type}
                                </p>
                            </div>

                            <span
                                className="rounded-full px-3 py-1 text-xs font-semibold text-white"
                                style={{
                                    backgroundColor:
                                        severityColors[incident.severity],
                                }}
                            >
                                {incident.severity}
                            </span>
                        </div>
                    ))}
                </div>
            </section>

        </div>
    );
}
