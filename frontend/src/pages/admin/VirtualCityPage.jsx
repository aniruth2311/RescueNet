
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Html, Line } from "@react-three/drei";
import api from "../../services/api";

// =====================================================
// VIRTUAL CITY DATA
// =====================================================

const buildingPositions = [-13, -7, 7, 13];

const buildings = [];

buildingPositions.forEach((x, xIndex) => {
    buildingPositions.forEach((z, zIndex) => {
        const height = 2 + ((xIndex * 3 + zIndex * 5) % 5) * 1.2;

        buildings.push({
            id: `${xIndex}-${zIndex}`,
            x,
            z,
            height,
            color:
                height > 6
                    ? "#64748b"
                    : height > 4
                        ? "#94a3b8"
                        : "#cbd5e1",
        });
    });
});

const vehicleRoutes = [
    {
        id: "ambulance-1",
        name: "Ambulance 01",
        color: "#ef4444",
        route: [
            [-15, 0.25, -10],
            [-10, 0.25, -10],
            [-10, 0.25, 10],
            [0, 0.25, 10],
            [0, 0.25, -10],
        ],
    },
    {
        id: "fire-engine-1",
        name: "Fire Engine 01",
        color: "#f97316",
        route: [
            [15, 0.25, 10],
            [10, 0.25, 10],
            [10, 0.25, -10],
            [0, 0.25, -10],
            [0, 0.25, 10],
        ],
    },
    {
        id: "rescue-vehicle-1",
        name: "Rescue Vehicle 01",
        color: "#2563eb",
        route: [
            [-15, 0.25, 10],
            [-10, 0.25, 10],
            [-10, 0.25, -10],
            [0, 0.25, -10],
            [0, 0.25, 10],
        ],
    },
];

// =====================================================
// CITY COMPONENTS
// =====================================================

function Building({ building, earthquake, intensity }) {
    const buildingRef = useRef();

    useFrame((state) => {
        if (!buildingRef.current) return;

        if (earthquake) {
            const time = state.clock.elapsedTime;
            const movement = intensity * 0.025;

            buildingRef.current.position.x =
                building.x + Math.sin(time * 18 + building.height) * movement;

            buildingRef.current.rotation.z =
                Math.sin(time * 16 + building.x) * movement * 0.15;

            buildingRef.current.rotation.x =
                Math.cos(time * 17 + building.z) * movement * 0.15;
        } else {
            buildingRef.current.position.set(building.x, 0, building.z);
            buildingRef.current.rotation.set(0, 0, 0);
        }
    });

    return (
        <group ref={buildingRef}>
            <mesh
                position={[0, building.height / 2, 0]}
                castShadow
                receiveShadow
            >
                <boxGeometry args={[3, building.height, 3]} />
                <meshStandardMaterial color={building.color} />
            </mesh>
        </group>
    );
}

function Tree({ position }) {
    return (
        <group position={position}>
            <mesh position={[0, 0.7, 0]}>
                <cylinderGeometry args={[0.12, 0.18, 1.4, 8]} />
                <meshStandardMaterial color="#854d0e" />
            </mesh>

            <mesh position={[0, 1.7, 0]}>
                <sphereGeometry args={[0.8, 8, 8]} />
                <meshStandardMaterial color="#16a34a" />
            </mesh>
        </group>
    );
}

function Road({ position, rotation = [0, 0, 0], size }) {
    return (
        <group position={position} rotation={rotation}>
            <mesh receiveShadow>
                <boxGeometry args={size} />
                <meshStandardMaterial color="#475569" />
            </mesh>
        </group>
    );
}

// =====================================================
// DISASTER EFFECTS
// =====================================================

function FloodEffect({ intensity }) {
    const waterRef = useRef();

    useFrame((state) => {
        if (!waterRef.current) return;

        waterRef.current.position.y =
            0.16 + Math.sin(state.clock.elapsedTime * 1.5) * 0.035;
    });

    return (
        <mesh
            ref={waterRef}
            position={[0, 0.16, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
        >
            <planeGeometry args={[40, 8 + intensity * 3]} />
            <meshStandardMaterial
                color="#0284c7"
                transparent
                opacity={0.48}
                roughness={0.25}
                metalness={0.2}
                depthWrite={false}
            />
        </mesh>
    );
}

function FireEffect({ position, intensity }) {
    const flameRef = useRef();
    const smokeRef = useRef();

    useFrame((state) => {
        const time = state.clock.elapsedTime;

        if (flameRef.current) {
            const pulse = 1 + Math.sin(time * 9) * 0.12;

            flameRef.current.scale.set(
                pulse,
                pulse * (0.9 + intensity * 0.15),
                pulse
            );
        }

        if (smokeRef.current) {
            smokeRef.current.position.y = 2.5 + ((time * 0.6) % 2.5);
            smokeRef.current.scale.setScalar(0.8 + ((time * 0.2) % 0.5));
        }
    });

    return (
        <group position={position}>
            <mesh
                ref={flameRef}
                position={[0, 1.1, 0]}
                castShadow
            >
                <coneGeometry args={[0.65, 2.2 + intensity * 0.4, 12]} />
                <meshStandardMaterial
                    color="#f97316"
                    emissive="#ea580c"
                    emissiveIntensity={1.5}
                />
            </mesh>

            <mesh position={[0, 0.9, 0]}>
                <sphereGeometry args={[0.5, 12, 12]} />
                <meshStandardMaterial
                    color="#facc15"
                    emissive="#f97316"
                    emissiveIntensity={1}
                />
            </mesh>

            <mesh ref={smokeRef} position={[0, 2.5, 0]}>
                <sphereGeometry args={[0.7, 10, 10]} />
                <meshStandardMaterial
                    color="#475569"
                    transparent
                    opacity={0.55}
                    depthWrite={false}
                />
            </mesh>
        </group>
    );
}

// =====================================================
// RESCUE VEHICLES AND TEAMS
// =====================================================

function RescueVehicle({ vehicle, moving }) {
    const vehicleRef = useRef();
    const routeProgress = useRef(0);

    useFrame((state, delta) => {
        if (!vehicleRef.current || !moving) return;

        const route = vehicle.route;

        routeProgress.current += delta * 0.22;

        const segment = Math.floor(routeProgress.current) % route.length;
        const nextSegment = (segment + 1) % route.length;
        const progress = routeProgress.current % 1;

        const current = route[segment];
        const next = route[nextSegment];

        const x = current[0] + (next[0] - current[0]) * progress;
        const z = current[2] + (next[2] - current[2]) * progress;

        vehicleRef.current.position.set(x, 0.25, z);

        vehicleRef.current.rotation.y = Math.atan2(
            next[0] - current[0],
            next[2] - current[2]
        );
    });

    return (
        <group ref={vehicleRef} position={vehicle.route[0]}>
            <mesh castShadow>
                <boxGeometry args={[1.8, 0.65, 1]} />
                <meshStandardMaterial color={vehicle.color} />
            </mesh>

            <mesh position={[0, 0.48, -0.05]} castShadow>
                <boxGeometry args={[1, 0.4, 0.85]} />
                <meshStandardMaterial color="#e2e8f0" />
            </mesh>

            <mesh position={[0, 0.75, 0]}>
                <boxGeometry args={[0.45, 0.12, 0.25]} />
                <meshStandardMaterial
                    color="#facc15"
                    emissive="#facc15"
                    emissiveIntensity={0.7}
                />
            </mesh>

            <Html
                position={[0, 1.6, 0]}
                center
                distanceFactor={10}
                zIndexRange={[100, 0]}
            >
                <div className="whitespace-nowrap rounded-md border border-white bg-slate-900 px-2 py-1 text-xs font-bold text-white shadow-lg">
                    {vehicle.name}
                </div>
            </Html>
        </group>
    );
}

function RescueTeamMarker({ position, name }) {
    return (
        <group position={position}>
            <mesh position={[0, 0.8, 0]} castShadow>
                <capsuleGeometry args={[0.25, 0.7, 4, 8]} />
                <meshStandardMaterial color="#16a34a" />
            </mesh>

            <mesh position={[0, 1.45, 0]}>
                <sphereGeometry args={[0.23, 12, 12]} />
                <meshStandardMaterial color="#fbbf24" />
            </mesh>

            <Html position={[0, 2, 0]} center distanceFactor={12}>
                <div className="whitespace-nowrap rounded bg-green-700 px-2 py-1 text-[10px] font-semibold text-white shadow">
                    {name}
                </div>
            </Html>
        </group>
    );
}

// =====================================================
// RISK ZONES
// =====================================================

function RiskZone({ position, radius, color, label }) {
    return (
        <group position={position}>
            <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, 0.12, 0]}
            >
                <circleGeometry args={[radius, 48]} />
                <meshBasicMaterial
                    color={color}
                    transparent
                    opacity={0.3}
                    depthWrite={false}
                />
            </mesh>

            <Html position={[0, 0.5, 0]} center distanceFactor={12}>
                <div className="whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-xs font-bold text-white shadow-lg">
                    {label}
                </div>
            </Html>
        </group>
    );
}

// =====================================================
// BACKEND INCIDENT MARKERS
// =====================================================

function getVirtualIncidentPosition(latitude, longitude) {
    if (
        latitude === null ||
        latitude === undefined ||
        latitude === "" ||
        longitude === null ||
        longitude === undefined ||
        longitude === ""
    ) {
        return null;
    }

    const lat = Number(latitude);
    const lon = Number(longitude);

    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
        return null;
    }

    const x = (lon - 80.2209) * 500;
    const z = -(lat - 13.0475) * 500;

    return [
        Math.max(-18, Math.min(18, x)),
        0.6,
        Math.max(-18, Math.min(18, z)),
    ];
}

function getIncidentColor(severity) {
    const colors = {
        LOW: "#eab308",
        MEDIUM: "#f97316",
        HIGH: "#ef4444",
        CRITICAL: "#991b1b",
    };

    return colors[String(severity || "").toUpperCase()] || "#64748b";
}

function IncidentMarker({ incident, onSelect }) {
    const position = getVirtualIncidentPosition(
        incident.latitude,
        incident.longitude
    );

    if (!position) return null;

    const markerColor = getIncidentColor(incident.severity);

    return (
        <group position={position}>
            <mesh>
                <sphereGeometry args={[0.65, 16, 16]} />
                <meshStandardMaterial
                    color={markerColor}
                    emissive={markerColor}
                    emissiveIntensity={0.45}
                />
            </mesh>

            <Html position={[0, 1.1, 0]} center distanceFactor={12}>
                <button
                    type="button"
                    onClick={(event) => {
                        event.stopPropagation();
                        onSelect(incident);
                    }}
                    className="whitespace-nowrap rounded-md border border-white bg-slate-900 px-2 py-1 text-xs font-bold text-white shadow-lg"
                >
                    Incident #{incident.id}
                </button>
            </Html>
        </group>
    );
}

// =====================================================
// 3D CITY SCENE
// =====================================================

function CityScene({
    disasterType,
    intensity,
    vehiclesMoving,
    showRiskZones,
    incidents,
    onSelectIncident,
}) {
    const trees = [
        [-17, 0, -16],
        [-17, 0, 16],
        [17, 0, -16],
        [17, 0, 16],
        [-18, 0, 7],
        [18, 0, -7],
    ];

    return (
        <>
            <ambientLight intensity={1.1} />

            <directionalLight
                position={[15, 25, 10]}
                intensity={2}
                castShadow
            />

            {/* City ground */}
            <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, -0.12, 0]}
                receiveShadow
            >
                <planeGeometry args={[40, 40]} />
                <meshStandardMaterial color="#86a88a" />
            </mesh>

            {/* Risk heatmap */}
            {showRiskZones && (
                <>
                    <RiskZone
                        position={[-14, 0, -14]}
                        radius={5}
                        color="#ef4444"
                        label="HIGH RISK"
                    />

                    <RiskZone
                        position={[14, 0, 14]}
                        radius={5}
                        color="#f97316"
                        label="MEDIUM RISK"
                    />

                    <RiskZone
                        position={[-14, 0, 14]}
                        radius={4}
                        color="#eab308"
                        label="LOW RISK"
                    />
                </>
            )}

            {/* Roads */}
            <Road position={[-10, 0.02, 0]} size={[1.4, 0.08, 40]} />
            <Road position={[0, 0.02, 0]} size={[1.4, 0.08, 40]} />
            <Road position={[10, 0.02, 0]} size={[1.4, 0.08, 40]} />
            <Road position={[0, 0.02, -10]} size={[40, 0.08, 1.4]} />
            <Road position={[0, 0.02, 10]} size={[40, 0.08, 1.4]} />

            {/* Road markings */}
            {[-10, 0, 10].map((x) =>
                [-15, -10, -5, 5, 10, 15].map((z) => (
                    <mesh
                        key={`mark-${x}-${z}`}
                        position={[x, 0.075, z]}
                    >
                        <boxGeometry args={[0.08, 0.02, 1.2]} />
                        <meshStandardMaterial color="#facc15" />
                    </mesh>
                ))
            )}

            {/* Central river */}
            <mesh
                position={[0, 0.04, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
            >
                <planeGeometry args={[40, 3.5]} />
                <meshStandardMaterial
                    color="#0ea5e9"
                    roughness={0.3}
                    metalness={0.2}
                />
            </mesh>

            {/* Disaster effects */}
            {disasterType === "flood" && (
                <FloodEffect intensity={intensity} />
            )}

            {disasterType === "fire" && (
                <>
                    <FireEffect position={[4, 0, 4]} intensity={intensity} />
                    <FireEffect position={[-4, 0, -4]} intensity={intensity} />
                </>
            )}

            {/* Buildings */}
            {buildings.map((building) => (
                <Building
                    key={building.id}
                    building={building}
                    earthquake={disasterType === "earthquake"}
                    intensity={intensity}
                />
            ))}

            {/* Trees */}
            {trees.map((position, index) => (
                <Tree key={index} position={position} />
            ))}

            {/* Vehicle routes */}
            {vehicleRoutes.map((vehicle) => (
                <Line
                    key={`route-${vehicle.id}`}
                    points={vehicle.route}
                    color={vehicle.color}
                    lineWidth={1.5}
                    transparent
                    opacity={0.65}
                />
            ))}

            {/* Virtual vehicles */}
            {vehicleRoutes.map((vehicle) => (
                <RescueVehicle
                    key={vehicle.id}
                    vehicle={vehicle}
                    moving={vehiclesMoving}
                />
            ))}

            {/* Rescue teams */}
            <RescueTeamMarker
                position={[-16, 0, -16]}
                name="Team Alpha"
            />

            <RescueTeamMarker
                position={[16, 0, -16]}
                name="Team Bravo"
            />

            {/* Backend incident markers */}
            {incidents.map((incident) => (
                <IncidentMarker
                    key={incident.id}
                    incident={incident}
                    onSelect={onSelectIncident}
                />
            ))}

            <OrbitControls
                makeDefault
                minDistance={12}
                maxDistance={55}
                maxPolarAngle={Math.PI / 2.05}
            />
        </>
    );
}

// =====================================================
// MAIN VIRTUAL CITY PAGE
// =====================================================

export default function VirtualCityPage() {
    const [disasterType, setDisasterType] = useState("none");
    const [intensity, setIntensity] = useState(2);

    const [durationSeconds, setDurationSeconds] = useState(120);
    const [elapsedSeconds, setElapsedSeconds] = useState(0);
    const [isRunning, setIsRunning] = useState(false);

    const [vehiclesMoving, setVehiclesMoving] = useState(false);
    const [showRiskZones, setShowRiskZones] = useState(true);

    const [incidents, setIncidents] = useState([]);
    const [selectedIncident, setSelectedIncident] = useState(null);
    const [incidentLoading, setIncidentLoading] = useState(false);
    const [incidentError, setIncidentError] = useState("");
    const [incidentRefreshKey, setIncidentRefreshKey] = useState(0);

    // Load incidents from backend.
    useEffect(() => {
        let isMounted = true;

        const loadIncidents = async () => {
            setIncidentLoading(true);
            setIncidentError("");

            try {
                const response = await api.get("/incidents/");

                const data = Array.isArray(response.data)
                    ? response.data
                    : response.data?.items ??
                    response.data?.incidents ??
                    [];

                if (isMounted) {
                    setIncidents(data);
                    setSelectedIncident(null);
                }
            } catch (error) {
                if (isMounted) {
                    setIncidentError(
                        error.response?.data?.detail ||
                        "Unable to load incidents. Check your login and backend connection."
                    );
                }
            } finally {
                if (isMounted) {
                    setIncidentLoading(false);
                }
            }
        };

        loadIncidents();

        return () => {
            isMounted = false;
        };
    }, [incidentRefreshKey]);

    // Simulation timer.
    useEffect(() => {
        if (!isRunning) return;

        const timer = setInterval(() => {
            setElapsedSeconds((previous) =>
                Math.min(previous + 1, durationSeconds)
            );
        }, 1000);

        return () => clearInterval(timer);
    }, [isRunning, durationSeconds]);

    useEffect(() => {
        if (elapsedSeconds >= durationSeconds) {
            setIsRunning(false);
        }
    }, [elapsedSeconds, durationSeconds]);

    const resetSimulation = () => {
        setIsRunning(false);
        setElapsedSeconds(0);
    };

    const formatTime = (seconds) => {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;

        return `${String(minutes).padStart(2, "0")}:${String(
            remainingSeconds
        ).padStart(2, "0")}`;
    };

    const progress =
        durationSeconds > 0
            ? (elapsedSeconds / durationSeconds) * 100
            : 0;

    const disasterNames = {
        none: "Normal City",
        flood: "Flood Simulation",
        fire: "Fire Simulation",
        earthquake: "Earthquake Simulation",
    };

    const incidentsWithCoordinates = incidents.filter((incident) =>
        getVirtualIncidentPosition(incident.latitude, incident.longitude)
    );

    return (
        <div className="space-y-6">

            {/* Page heading and navigation */}
            <section>
                <h1 className="text-2xl font-bold text-slate-900">
                    3D Virtual Chennai City
                </h1>

                <p className="mt-1 text-sm text-slate-600">
                    Explore the virtual city and activate simulated disaster effects.
                </p>

                <div className="mt-4 flex flex-wrap gap-3">
                    <Link
                        to="/admin/disaster-map"
                        className="inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                        Open 2D Disaster Map
                    </Link>
                </div>
            </section>

            {/* Simulation disclaimer */}
            <section className="rounded-lg border border-indigo-200 bg-indigo-50 p-4">
                <p className="font-semibold text-indigo-800">
                    Virtual Environment – Simulation Mode
                </p>

                <p className="mt-1 text-sm text-indigo-700">
                    This is an illustrative 3D environment. Disaster effects,
                    buildings and locations are simulated and do not represent
                    verified real-world conditions in Chennai.
                </p>
            </section>

            {/* Disaster controls */}
            <section className="rounded-xl border bg-white p-5 shadow-sm">
                <h2 className="font-semibold text-slate-900">
                    Disaster Simulation Controls
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                    Select one effect to display in the virtual city.
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                    {[
                        { value: "none", label: "Normal City" },
                        { value: "flood", label: "Flood" },
                        { value: "fire", label: "Fire" },
                        { value: "earthquake", label: "Earthquake" },
                    ].map((option) => (
                        <button
                            key={option.value}
                            type="button"
                            onClick={() => setDisasterType(option.value)}
                            className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${disasterType === option.value
                                    ? "border-blue-700 bg-blue-700 text-white"
                                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                                }`}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>

                <div className="mt-5 max-w-md">
                    <div className="flex items-center justify-between">
                        <label
                            htmlFor="disaster-intensity"
                            className="text-sm font-medium text-slate-700"
                        >
                            Disaster intensity
                        </label>

                        <span className="text-sm font-semibold text-blue-700">
                            Level {intensity}
                        </span>
                    </div>

                    <input
                        id="disaster-intensity"
                        type="range"
                        min="1"
                        max="3"
                        step="1"
                        value={intensity}
                        onChange={(event) =>
                            setIntensity(Number(event.target.value))
                        }
                        className="mt-2 w-full accent-blue-700"
                    />

                    <div className="flex justify-between text-xs text-slate-500">
                        <span>Low</span>
                        <span>Medium</span>
                        <span>High</span>
                    </div>
                </div>

                <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm">
                    <span className="font-medium text-slate-700">
                        Active mode:{" "}
                    </span>

                    <span className="font-semibold text-blue-700">
                        {disasterNames[disasterType]}
                    </span>
                </div>
            </section>

            {/* Backend incident integration */}
            <section className="rounded-xl border bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="font-semibold text-slate-900">
                            Live Incident Records
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Incident records retrieved from the RescueNet backend.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() =>
                            setIncidentRefreshKey((previous) => previous + 1)
                        }
                        disabled={incidentLoading}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                        {incidentLoading ? "Loading..." : "Refresh Incidents"}
                    </button>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-lg bg-slate-50 p-3">
                        <p className="text-xs text-slate-500">
                            Retrieved incidents
                        </p>
                        <p className="mt-1 text-2xl font-bold text-slate-900">
                            {incidents.length}
                        </p>
                    </div>

                    <div className="rounded-lg bg-slate-50 p-3">
                        <p className="text-xs text-slate-500">
                            With coordinates
                        </p>
                        <p className="mt-1 text-2xl font-bold text-slate-900">
                            {incidentsWithCoordinates.length}
                        </p>
                    </div>

                    <div className="rounded-lg bg-slate-50 p-3">
                        <p className="text-xs text-slate-500">
                            Selected incident
                        </p>
                        <p className="mt-1 text-2xl font-bold text-slate-900">
                            {selectedIncident
                                ? `#${selectedIncident.id}`
                                : "None"}
                        </p>
                    </div>
                </div>

                {incidentLoading && (
                    <p className="mt-4 text-sm text-blue-700">
                        Loading incident records...
                    </p>
                )}

                {incidentError && (
                    <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                        {incidentError}
                    </p>
                )}

                {!incidentLoading && !incidentError && incidents.length === 0 && (
                    <p className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                        No incidents were returned by the backend.
                    </p>
                )}

                {selectedIncident && (
                    <div className="mt-5 rounded-lg border border-blue-200 bg-blue-50 p-4">
                        <div className="flex items-center justify-between gap-3">
                            <h3 className="font-semibold text-blue-900">
                                Incident #{selectedIncident.id}
                            </h3>

                            <button
                                type="button"
                                onClick={() => setSelectedIncident(null)}
                                className="text-sm font-medium text-blue-700 hover:underline"
                            >
                                Close
                            </button>
                        </div>

                        <p className="mt-2 text-sm font-medium text-slate-800">
                            {selectedIncident.title || "Untitled incident"}
                        </p>

                        <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                            <p>
                                <strong>Severity:</strong>{" "}
                                {selectedIncident.severity || "Not specified"}
                            </p>

                            <p>
                                <strong>Status:</strong>{" "}
                                {selectedIncident.status || "Not specified"}
                            </p>

                            <p>
                                <strong>Location:</strong>{" "}
                                {selectedIncident.location_description || "Not specified"}
                            </p>

                            <p>
                                <strong>Disaster Type ID:</strong>{" "}
                                {selectedIncident.disaster_type_id ?? "Not specified"}
                            </p>
                        </div>
                    </div>
                )}

                <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-600">
                    <span>🟡 Low</span>
                    <span>🟠 Medium</span>
                    <span>🔴 High</span>
                    <span>🟥 Critical</span>
                </div>

                <p className="mt-3 text-xs text-slate-500">
                    Only incidents with valid coordinates are displayed in the
                    3D city. Their positions are illustrative and are not precise
                    geographical locations.
                </p>
            </section>

            {/* 4D simulation timeline */}
            <section className="rounded-xl border bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="font-semibold text-slate-900">
                            4D Simulation Timeline
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Control the virtual simulation clock.
                        </p>
                    </div>

                    <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${isRunning
                                ? "bg-green-100 text-green-700"
                                : elapsedSeconds >= durationSeconds
                                    ? "bg-blue-100 text-blue-700"
                                    : "bg-slate-100 text-slate-700"
                            }`}
                    >
                        {isRunning
                            ? "Running"
                            : elapsedSeconds >= durationSeconds
                                ? "Completed"
                                : elapsedSeconds > 0
                                    ? "Paused"
                                    : "Not Started"}
                    </span>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <div>
                        <label
                            htmlFor="simulation-duration"
                            className="text-sm font-medium text-slate-700"
                        >
                            Simulation Duration
                        </label>

                        <select
                            id="simulation-duration"
                            value={durationSeconds}
                            disabled={isRunning}
                            onChange={(event) => {
                                setDurationSeconds(Number(event.target.value));
                                setElapsedSeconds(0);
                            }}
                            className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
                        >
                            <option value={60}>1 Minute</option>
                            <option value={120}>2 Minutes</option>
                            <option value={300}>5 Minutes</option>
                            <option value={600}>10 Minutes</option>
                        </select>
                    </div>

                    <div className="rounded-lg bg-slate-50 p-3">
                        <p className="text-sm text-slate-500">
                            Current Simulation Time
                        </p>

                        <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
                            {formatTime(elapsedSeconds)}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                            Total duration: {formatTime(durationSeconds)}
                        </p>
                    </div>
                </div>

                {/* Timeline progress */}
                <div className="mt-5">
                    <div className="mb-2 flex justify-between text-xs text-slate-500">
                        <span>Start – 00:00</span>
                        <span>End – {formatTime(durationSeconds)}</span>
                    </div>

                    <div className="h-3 overflow-hidden rounded-full bg-slate-200">
                        <div
                            className="h-full rounded-full bg-blue-600 transition-all duration-500"
                            style={{ width: `${progress}%` }}
                        />
                    </div>

                    <p className="mt-2 text-right text-sm font-semibold text-blue-700">
                        {Math.round(progress)}% completed
                    </p>
                </div>

                {/* Playback controls */}
                <div className="mt-5 flex flex-wrap gap-3">
                    <button
                        type="button"
                        disabled={isRunning || elapsedSeconds >= durationSeconds}
                        onClick={() => setIsRunning(true)}
                        className="rounded-lg bg-green-600 px-5 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        Start
                    </button>

                    <button
                        type="button"
                        disabled={!isRunning}
                        onClick={() => setIsRunning(false)}
                        className="rounded-lg bg-amber-500 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        Pause
                    </button>

                    <button
                        type="button"
                        onClick={resetSimulation}
                        className="rounded-lg border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                        Reset
                    </button>
                </div>

                <p className="mt-4 text-xs text-slate-500">
                    Simulation clock is illustrative. It does not represent
                    real-world disaster time or live emergency conditions.
                </p>
            </section>

            {/* Virtual rescue operations */}
            <section className="rounded-xl border bg-white p-5 shadow-sm">
                <div>
                    <h2 className="font-semibold text-slate-900">
                        Virtual Rescue Operations
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Control simulated emergency vehicles and view virtual rescue teams.
                    </p>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-lg border border-red-200 bg-red-50 p-3">
                        <p className="font-semibold text-red-700">
                            Ambulance 01
                        </p>
                        <p className="mt-1 text-xs text-red-600">
                            Medical response vehicle
                        </p>
                    </div>

                    <div className="rounded-lg border border-orange-200 bg-orange-50 p-3">
                        <p className="font-semibold text-orange-700">
                            Fire Engine 01
                        </p>
                        <p className="mt-1 text-xs text-orange-600">
                            Fire response vehicle
                        </p>
                    </div>

                    <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
                        <p className="font-semibold text-blue-700">
                            Rescue Vehicle 01
                        </p>
                        <p className="mt-1 text-xs text-blue-600">
                            General rescue vehicle
                        </p>
                    </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-3">
                    <button
                        type="button"
                        onClick={() => setVehiclesMoving(true)}
                        disabled={vehiclesMoving}
                        className="rounded-lg bg-green-600 px-5 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        Start Vehicle Movement
                    </button>

                    <button
                        type="button"
                        onClick={() => setVehiclesMoving(false)}
                        disabled={!vehiclesMoving}
                        className="rounded-lg bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        Stop Vehicle Movement
                    </button>
                </div>

                <p className="mt-3 text-xs text-slate-500">
                    Vehicle movement status:{" "}
                    <span className="font-semibold">
                        {vehiclesMoving ? "Moving" : "Stopped"}
                    </span>
                </p>

                <p className="mt-2 text-xs text-slate-500">
                    All vehicles, routes and rescue team markers are simulated.
                    They are not connected to actual emergency teams or GPS tracking.
                </p>
            </section>

            {/* Disaster risk heatmap controls */}
            <section className="rounded-xl border bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="font-semibold text-slate-900">
                            Disaster Risk Heatmap
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            View illustrative disaster-risk zones in the virtual city.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => setShowRiskZones((previous) => !previous)}
                        className={`rounded-lg px-4 py-2 text-sm font-semibold text-white ${showRiskZones
                                ? "bg-red-600 hover:bg-red-700"
                                : "bg-slate-600 hover:bg-slate-700"
                            }`}
                    >
                        {showRiskZones ? "Hide Risk Zones" : "Show Risk Zones"}
                    </button>
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                    <div className="flex items-center gap-3 rounded-lg border p-3">
                        <span className="h-5 w-5 rounded-full bg-red-500" />
                        <div>
                            <p className="text-sm font-semibold text-slate-800">
                                High Risk
                            </p>
                            <p className="text-xs text-slate-500">
                                Illustrative high-risk zone
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 rounded-lg border p-3">
                        <span className="h-5 w-5 rounded-full bg-orange-500" />
                        <div>
                            <p className="text-sm font-semibold text-slate-800">
                                Medium Risk
                            </p>
                            <p className="text-xs text-slate-500">
                                Illustrative medium-risk zone
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 rounded-lg border p-3">
                        <span className="h-5 w-5 rounded-full bg-yellow-500" />
                        <div>
                            <p className="text-sm font-semibold text-slate-800">
                                Low Risk
                            </p>
                            <p className="text-xs text-slate-500">
                                Illustrative low-risk zone
                            </p>
                        </div>
                    </div>
                </div>

                <p className="mt-4 text-xs text-slate-500">
                    Risk zones use predefined demonstration values. They are not
                    generated from real-world sensor data or validated risk models.
                </p>
            </section>

            {/* 3D city viewer */}
            <section className="overflow-hidden rounded-xl border bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
                    <div>
                        <h2 className="font-semibold text-slate-900">
                            Virtual City Explorer
                        </h2>

                        <p className="text-xs text-slate-500">
                            Drag to rotate, scroll to zoom and right-drag to pan.
                        </p>
                    </div>

                    <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                        3D Environment Active
                    </span>
                </div>

                <div className="h-[480px] w-full bg-slate-200 sm:h-[600px]">
                    <Canvas
                        camera={{
                            position: [27, 25, 27],
                            fov: 45,
                        }}
                        dpr={[1, 1.5]}
                        gl={{ antialias: true }}
                    >
                        <color attach="background" args={["#dbeafe"]} />

                        <CityScene
                            disasterType={disasterType}
                            intensity={intensity}
                            vehiclesMoving={vehiclesMoving}
                            showRiskZones={showRiskZones}
                            incidents={incidents}
                            onSelectIncident={setSelectedIncident}
                        />
                    </Canvas>
                </div>

                <div className="flex flex-wrap gap-4 border-t p-4 text-xs text-slate-600">
                    <span>🟩 Green space</span>
                    <span>🩶 Buildings</span>
                    <span>⬛ Roads</span>
                    <span>🟦 River</span>

                    {disasterType === "flood" && <span>🌊 Flood water</span>}
                    {disasterType === "fire" && <span>🔥 Fire and smoke</span>}
                    {disasterType === "earthquake" && <span>〰️ Building movement</span>}
                </div>
            </section>

            {/* Navigation instructions */}
            <section className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border bg-white p-4">
                    <h3 className="font-semibold text-slate-800">Rotate</h3>
                    <p className="mt-1 text-sm text-slate-600">
                        Hold the left mouse button and drag.
                    </p>
                </div>

                <div className="rounded-xl border bg-white p-4">
                    <h3 className="font-semibold text-slate-800">Zoom</h3>
                    <p className="mt-1 text-sm text-slate-600">
                        Use your mouse scroll wheel.
                    </p>
                </div>

                <div className="rounded-xl border bg-white p-4">
                    <h3 className="font-semibold text-slate-800">Pan</h3>
                    <p className="mt-1 text-sm text-slate-600">
                        Hold the right mouse button and drag.
                    </p>
                </div>
            </section>
        </div>
    );
}
