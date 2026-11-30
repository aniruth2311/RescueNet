
import { useCallback, useEffect, useState } from "react";
import {
    Package,
    Warehouse,
    RefreshCw,
    Plus,
    Pencil,
    Truck,
    RotateCcw,
    History,
    Users,
    AlertCircle,
    CheckCircle,
    X,
} from "lucide-react";

import rescueService from "../../services/rescueService";

const inputClass =
    "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

const buttonClass =
    "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";

const statusStyles = {
    AVAILABLE: "bg-green-100 text-green-700",
    LOW_STOCK: "bg-yellow-100 text-yellow-700",
    UNAVAILABLE: "bg-red-100 text-red-700",
    OPEN: "bg-green-100 text-green-700",
    FULL: "bg-orange-100 text-orange-700",
    CLOSED: "bg-slate-200 text-slate-700",
};

function StatusBadge({ value }) {
    return (
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[value] || "bg-slate-100 text-slate-700"}`}>
            {(value || "UNKNOWN").replaceAll("_", " ")}
        </span>
    );
}

function StatCard({ label, value, icon: Icon, color }) {
    return (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">{label}</p>
                <div className={`rounded-lg p-3 ${color}`}>
                    <Icon size={21} />
                </div>
            </div>
            <p className="mt-3 text-3xl font-bold text-slate-900">{value}</p>
        </div>
    );
}

function EmptyMessage({ children }) {
    return (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            {children}
        </div>
    );
}

export default function ResourceShelterManagementPage() {
    const [activeTab, setActiveTab] = useState("resources");

    const [resources, setResources] = useState([]);
    const [missions, setMissions] = useState([]);
    const [shelters, setShelters] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [capacityError, setCapacityError] = useState("");
    // Resource forms
    const [showResourceForm, setShowResourceForm] = useState(false);
    const [editingResourceId, setEditingResourceId] = useState(null);
    const [resourceForm, setResourceForm] = useState({
        name: "",
        resource_type: "",
        quantity_total: "",
        quantity_available: "",
        unit: "",
        location: "",
    });

    // Allocation form
    const [selectedMissionId, setSelectedMissionId] = useState("");
    const [allocationForm, setAllocationForm] = useState({
        resource_id: "",
        quantity: "",
    });
    const [allocations, setAllocations] = useState([]);
    const [allocationLoading, setAllocationLoading] = useState(false);

    // Shelter forms
    const [showShelterForm, setShowShelterForm] = useState(false);
    const [editingShelterId, setEditingShelterId] = useState(null);
    const [shelterForm, setShelterForm] = useState({
        name: "",
        address: "",
        latitude: "",
        longitude: "",
        capacity: "",
        available_capacity: "",
        contact_phone: "",
        status: "OPEN",
    });

    const [selectedShelterId, setSelectedShelterId] = useState("");
    const [capacityForm, setCapacityForm] = useState({
        available_capacity: "",
        status: "OPEN",
        remarks: "",
    });
    const [shelterHistory, setShelterHistory] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);

    const activeMissions = missions.filter((mission) =>
        ["ASSIGNED", "ACCEPTED", "IN_PROGRESS"].includes(mission.status)
    );

    const loadAllData = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const [resourceData, missionData, shelterData] =
                await Promise.all([
                    rescueService.getResources(),
                    rescueService.getMissions(),
                    rescueService.getShelters(),
                ]);

            setResources(resourceData);
            setMissions(missionData);
            setShelters(shelterData);

            setSelectedMissionId((current) => {
                if (
                    current &&
                    missionData.some(
                        (mission) =>
                            String(mission.id) === String(current) &&
                            ["ASSIGNED", "ACCEPTED", "IN_PROGRESS"].includes(
                                mission.status
                            )
                    )
                ) {
                    return current;
                }

                return "";
            });

            setSelectedShelterId((current) => {
                if (
                    current &&
                    shelterData.some(
                        (shelter) => String(shelter.id) === String(current)
                    )
                ) {
                    return current;
                }

                return shelterData.length
                    ? String(shelterData[0].id)
                    : "";
            });
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to load resource and shelter information."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadAllData();
    }, [loadAllData]);

    const loadAllocations = useCallback(async (missionId) => {
        if (!missionId) {
            setAllocations([]);
            return;
        }

        try {
            setAllocationLoading(true);
            const data =
                await rescueService.getMissionResourceAllocations(missionId);
            setAllocations(data);
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to load mission allocations."
            );
        } finally {
            setAllocationLoading(false);
        }
    }, []);

    useEffect(() => {
        loadAllocations(selectedMissionId);
    }, [selectedMissionId, loadAllocations]);

    const loadShelterHistory = useCallback(async (shelterId) => {
        if (!shelterId) {
            setShelterHistory([]);
            return;
        }

        try {
            setHistoryLoading(true);
            const data =
                await rescueService.getShelterUpdateHistory(shelterId);
            setShelterHistory(data);
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to load shelter history."
            );
        } finally {
            setHistoryLoading(false);
        }
    }, []);

    useEffect(() => {
        loadShelterHistory(selectedShelterId);
    }, [selectedShelterId, loadShelterHistory]);

    const clearMessages = () => {
        setError("");
        setSuccess("");
    };

    const handleResourceFormChange = (event) => {
        const { name, value } = event.target;
        setResourceForm((current) => ({ ...current, [name]: value }));
    };

    const openNewResourceForm = () => {
        clearMessages();
        setEditingResourceId(null);
        setResourceForm({
            name: "",
            resource_type: "",
            quantity_total: "",
            quantity_available: "",
            unit: "",
            location: "",
        });
        setShowResourceForm(true);
    };

    const openEditResourceForm = (resource) => {
        clearMessages();
        setEditingResourceId(resource.id);
        setResourceForm({
            name: resource.name || "",
            resource_type: resource.resource_type || "",
            quantity_total: resource.quantity_total ?? "",
            quantity_available: resource.quantity_available ?? "",
            unit: resource.unit || "",
            location: resource.location || "",
        });
        setShowResourceForm(true);
    };

    const submitResourceForm = async (event) => {
        event.preventDefault();
        clearMessages();

        const total = Number(resourceForm.quantity_total);
        const available =
            resourceForm.quantity_available === ""
                ? total
                : Number(resourceForm.quantity_available);

        if (
            !Number.isInteger(total) ||
            !Number.isInteger(available) ||
            total < 0 ||
            available < 0 ||
            available > total
        ) {
            setError("Enter valid stock quantities. Available stock cannot exceed total stock.");
            return;
        }

        const payload = {
            name: resourceForm.name.trim(),
            resource_type: resourceForm.resource_type.trim(),
            quantity_total: total,
            quantity_available: available,
            unit: resourceForm.unit.trim() || null,
            location: resourceForm.location.trim() || null,
        };

        try {
            setSaving(true);

            if (editingResourceId) {
                await rescueService.updateResource(editingResourceId, payload);
                setSuccess("Resource updated successfully.");
            } else {
                await rescueService.createResource(payload);
                setSuccess("Resource created successfully.");
            }

            setShowResourceForm(false);
            setEditingResourceId(null);
            await loadAllData();
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to save resource."
            );
        } finally {
            setSaving(false);
        }
    };

    const submitAllocation = async (event) => {
        event.preventDefault();
        clearMessages();

        const resourceId = Number(allocationForm.resource_id);
        const quantity = Number(allocationForm.quantity);
        const resource = resources.find((item) => item.id === resourceId);

        if (!selectedMissionId) {
            setError("Select an active mission first.");
            return;
        }

        if (!resource || !Number.isInteger(quantity) || quantity <= 0) {
            setError("Select a resource and enter a valid allocation quantity.");
            return;
        }

        if (quantity > (resource.quantity_available || 0)) {
            setError("Requested quantity exceeds available stock.");
            return;
        }

        try {
            setSaving(true);

            await rescueService.allocateResourceToMission(
                Number(selectedMissionId),
                {
                    resource_id: resourceId,
                    quantity,
                }
            );

            setSuccess("Resource allocated to mission successfully.");
            setAllocationForm({ resource_id: "", quantity: "" });

            await Promise.all([
                loadAllData(),
                loadAllocations(selectedMissionId),
            ]);
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to allocate resource."
            );
        } finally {
            setSaving(false);
        }
    };

    const returnAllocation = async (allocationId) => {
        clearMessages();

        try {
            setSaving(true);

            await rescueService.returnResourceAllocation(allocationId);

            setSuccess("Allocated resource returned successfully.");

            await Promise.all([
                loadAllData(),
                loadAllocations(selectedMissionId),
            ]);
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to return resource allocation."
            );
        } finally {
            setSaving(false);
        }
    };

    const openNewShelterForm = () => {
        clearMessages();
        setEditingShelterId(null);
        setShelterForm({
            name: "",
            address: "",
            latitude: "",
            longitude: "",
            capacity: "",
            available_capacity: "",
            contact_phone: "",
            status: "OPEN",
        });
        setShowShelterForm(true);
    };

    const openEditShelterForm = (shelter) => {
        clearMessages();
        setEditingShelterId(shelter.id);
        setShelterForm({
            name: shelter.name || "",
            address: shelter.address || "",
            latitude: shelter.latitude ?? "",
            longitude: shelter.longitude ?? "",
            capacity: shelter.capacity ?? "",
            available_capacity: shelter.available_capacity ?? "",
            contact_phone: shelter.contact_phone || "",
            status: shelter.status || "OPEN",
        });
        setShowShelterForm(true);
    };

    const handleShelterFormChange = (event) => {
        const { name, value } = event.target;
        setShelterForm((current) => ({ ...current, [name]: value }));
    };

    const submitShelterForm = async (event) => {
        event.preventDefault();
        clearMessages();

        const capacity = Number(shelterForm.capacity);
        const available =
            shelterForm.available_capacity === ""
                ? capacity
                : Number(shelterForm.available_capacity);

        if (
            !Number.isInteger(capacity) ||
            !Number.isInteger(available) ||
            capacity < 0 ||
            available < 0 ||
            available > capacity
        ) {
            setError("Enter valid shelter capacity values.");
            return;
        }

        if (shelterForm.status === "FULL" && available !== 0) {
            setError("A FULL shelter must have zero available capacity.");
            return;
        }

        const payload = {
            name: shelterForm.name.trim(),
            address: shelterForm.address.trim() || null,
            latitude:
                shelterForm.latitude === ""
                    ? null
                    : Number(shelterForm.latitude),
            longitude:
                shelterForm.longitude === ""
                    ? null
                    : Number(shelterForm.longitude),
            capacity,
            available_capacity: available,
            contact_phone: shelterForm.contact_phone.trim() || null,
            status: shelterForm.status,
            is_simulated: true,
        };

        try {
            setSaving(true);

            if (editingShelterId) {
                await rescueService.updateShelter(editingShelterId, payload);
                setSuccess("Shelter updated successfully.");
            } else {
                await rescueService.createShelter(payload);
                setSuccess("Simulated shelter created successfully.");
            }

            setShowShelterForm(false);
            setEditingShelterId(null);
            await loadAllData();
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                "Unable to save shelter."
            );
        } finally {
            setSaving(false);
        }
    };

    const selectedShelter = shelters.find(
        (shelter) => String(shelter.id) === String(selectedShelterId)
    );

    useEffect(() => {
        if (selectedShelter) {
            setCapacityForm({
                available_capacity: selectedShelter.available_capacity,
                status: selectedShelter.status || "OPEN",
                remarks: "",
            });
        }
    }, [selectedShelterId, selectedShelter?.available_capacity, selectedShelter?.status]);

    const submitCapacityUpdate = async (event) => {
        event.preventDefault();

        clearMessages();
        setCapacityError("");

        if (!selectedShelter) {
            setCapacityError("Select a shelter first.");
            return;
        }

        const available = Number(capacityForm.available_capacity);

        if (
            !Number.isInteger(available) ||
            available < 0 ||
            available > selectedShelter.capacity
        ) {
            setCapacityError(
                "Available capacity must be between zero and total capacity."
            );
            return;
        }

        if (available === 0 && capacityForm.status === "OPEN") {
            setCapacityError(
                "A shelter with zero available capacity cannot be OPEN."
            );
            return;
        }

        if (available > 0 && capacityForm.status === "FULL") {
            setCapacityError(
                "A FULL shelter must have zero available capacity."
            );
            return;
        }

        try {
            setSaving(true);

            await rescueService.updateShelterCapacity(selectedShelter.id, {
                available_capacity: available,
                status: capacityForm.status,
                remarks: capacityForm.remarks.trim() || null,
            });

            setSuccess("Shelter capacity updated and history recorded.");

            await Promise.all([
                loadAllData(),
                loadShelterHistory(selectedShelter.id),
            ]);

            setCapacityForm((current) => ({
                ...current,
                remarks: "",
            }));
        } catch (err) {
            setCapacityError(
                err.response?.data?.detail ||
                "Unable to update shelter capacity."
            );
        } finally {
            setSaving(false);
        }
    };
    const formatDate = (value) => {
        if (!value) return "Not available";
        const date = new Date(value);
        return Number.isNaN(date.getTime())
            ? "Not available"
            : date.toLocaleString();
    };

    if (loading) {
        return (
            <div className="flex min-h-64 items-center justify-center gap-3 text-slate-600">
                <RefreshCw className="animate-spin" size={22} />
                Loading resource and shelter management...
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">
                        Resource & Shelter Management
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Manage simulated emergency inventory, mission allocations and shelter capacity.
                    </p>
                    <p className="mt-1 text-xs font-medium text-blue-700">
                        DEMO ENVIRONMENT · SIMULATED DATA
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => {
                        clearMessages();
                        loadAllData();
                    }}
                    className={`${buttonClass} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`}
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            {error && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    <AlertCircle size={18} className="mt-0.5 shrink-0" />
                    {error}
                </div>
            )}

            {success && (
                <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                    <CheckCircle size={18} className="mt-0.5 shrink-0" />
                    {success}
                </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    label="Resource Types"
                    value={resources.length}
                    icon={Package}
                    color="bg-blue-100 text-blue-700"
                />
                <StatCard
                    label="Total Stock"
                    value={resources.reduce(
                        (sum, item) => sum + (item.quantity_total || 0),
                        0
                    )}
                    icon={Warehouse}
                    color="bg-purple-100 text-purple-700"
                />
                <StatCard
                    label="Active Missions"
                    value={activeMissions.length}
                    icon={Truck}
                    color="bg-orange-100 text-orange-700"
                />
                <StatCard
                    label="Shelters"
                    value={shelters.length}
                    icon={Users}
                    color="bg-green-100 text-green-700"
                />
            </div>

            <div className="flex flex-wrap gap-2 border-b border-slate-200">
                <button
                    type="button"
                    onClick={() => {
                        clearMessages();
                        setActiveTab("resources");
                    }}
                    className={`rounded-t-lg px-5 py-3 text-sm font-semibold ${activeTab === "resources"
                        ? "border-b-2 border-blue-600 bg-blue-50 text-blue-700"
                        : "text-slate-500 hover:bg-slate-50"
                        }`}
                >
                    <Package className="mr-2 inline" size={17} />
                    Resource Inventory
                </button>

                <button
                    type="button"
                    onClick={() => {
                        clearMessages();
                        setActiveTab("shelters");
                    }}
                    className={`rounded-t-lg px-5 py-3 text-sm font-semibold ${activeTab === "shelters"
                        ? "border-b-2 border-blue-600 bg-blue-50 text-blue-700"
                        : "text-slate-500 hover:bg-slate-50"
                        }`}
                >
                    <Warehouse className="mr-2 inline" size={17} />
                    Shelter Management
                </button>
            </div>

            {activeTab === "resources" && (
                <div className="space-y-6">
                    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="text-lg font-bold text-slate-900">
                                    Resource Inventory
                                </h2>
                                <p className="text-sm text-slate-500">
                                    Current stock and availability.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={openNewResourceForm}
                                className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}
                            >
                                <Plus size={16} />
                                Add Resource
                            </button>
                        </div>

                        {showResourceForm && (
                            <form
                                onSubmit={submitResourceForm}
                                className="mb-6 space-y-4 rounded-xl border border-blue-200 bg-blue-50/50 p-4"
                            >
                                <div className="flex items-center justify-between">
                                    <h3 className="font-semibold text-slate-800">
                                        {editingResourceId ? "Edit Resource" : "Create Resource"}
                                    </h3>
                                    <button
                                        type="button"
                                        onClick={() => setShowResourceForm(false)}
                                        className="text-slate-500 hover:text-red-600"
                                    >
                                        <X size={19} />
                                    </button>
                                </div>

                                <div className="grid gap-4 md:grid-cols-2">
                                    <label className="text-sm font-medium text-slate-700">
                                        Resource Name *
                                        <input
                                            required
                                            minLength={2}
                                            name="name"
                                            value={resourceForm.name}
                                            onChange={handleResourceFormChange}
                                            className={inputClass}
                                        />
                                    </label>

                                    <label className="text-sm font-medium text-slate-700">
                                        Resource Type *
                                        <input
                                            required
                                            minLength={2}
                                            name="resource_type"
                                            value={resourceForm.resource_type}
                                            onChange={handleResourceFormChange}
                                            placeholder="Medical, Food, Water..."
                                            className={inputClass}
                                        />
                                    </label>

                                    <label className="text-sm font-medium text-slate-700">
                                        Total Quantity *
                                        <input
                                            required
                                            type="number"
                                            min="0"
                                            step="1"
                                            name="quantity_total"
                                            value={resourceForm.quantity_total}
                                            onChange={handleResourceFormChange}
                                            className={inputClass}
                                        />
                                    </label>

                                    <label className="text-sm font-medium text-slate-700">
                                        Available Quantity
                                        <input
                                            type="number"
                                            min="0"
                                            step="1"
                                            name="quantity_available"
                                            value={resourceForm.quantity_available}
                                            onChange={handleResourceFormChange}
                                            placeholder="Defaults to total quantity"
                                            className={inputClass}
                                        />
                                    </label>

                                    <label className="text-sm font-medium text-slate-700">
                                        Unit
                                        <input
                                            name="unit"
                                            value={resourceForm.unit}
                                            onChange={handleResourceFormChange}
                                            placeholder="Packets, Kits, Bottles..."
                                            className={inputClass}
                                        />
                                    </label>

                                    <label className="text-sm font-medium text-slate-700">
                                        Storage Location
                                        <input
                                            name="location"
                                            value={resourceForm.location}
                                            onChange={handleResourceFormChange}
                                            className={inputClass}
                                        />
                                    </label>
                                </div>

                                <button
                                    disabled={saving}
                                    className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}
                                >
                                    {saving ? "Saving..." : editingResourceId ? "Update Resource" : "Create Resource"}
                                </button>
                            </form>
                        )}

                        {resources.length === 0 ? (
                            <EmptyMessage>No resources found.</EmptyMessage>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[750px] text-left text-sm">
                                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                        <tr>
                                            <th className="p-3">Resource</th>
                                            <th className="p-3">Type</th>
                                            <th className="p-3">Total</th>
                                            <th className="p-3">Available</th>
                                            <th className="p-3">Location</th>
                                            <th className="p-3">Status</th>
                                            <th className="p-3">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {resources.map((resource) => (
                                            <tr key={resource.id}>
                                                <td className="p-3 font-semibold text-slate-800">
                                                    {resource.name}
                                                </td>
                                                <td className="p-3">{resource.resource_type}</td>
                                                <td className="p-3">
                                                    {resource.quantity_total} {resource.unit || ""}
                                                </td>
                                                <td className="p-3 font-semibold">
                                                    {resource.quantity_available}
                                                </td>
                                                <td className="p-3">{resource.location || "—"}</td>
                                                <td className="p-3">
                                                    <StatusBadge value={resource.status} />
                                                </td>
                                                <td className="p-3">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditResourceForm(resource)}
                                                        className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                                                    >
                                                        <Pencil size={14} />
                                                        Edit
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>

                    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <h2 className="text-lg font-bold text-slate-900">
                            Mission Resource Allocation
                        </h2>
                        <p className="mb-4 text-sm text-slate-500">
                            Allocate available stock to active rescue missions.
                        </p>

                        <div className="mb-4">
                            <label className="text-sm font-medium text-slate-700">
                                Select Active Mission
                                <select
                                    value={selectedMissionId}
                                    onChange={(event) => setSelectedMissionId(event.target.value)}
                                    className={inputClass}
                                >
                                    <option value="">Choose a mission</option>
                                    {activeMissions.map((mission) => (
                                        <option key={mission.id} value={mission.id}>
                                            #{mission.id} - {mission.title} ({mission.status})
                                        </option>
                                    ))}
                                </select>
                            </label>
                        </div>

                        {activeMissions.length === 0 && (
                            <p className="mb-4 rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800">
                                No active missions are currently available for resource allocation.
                            </p>
                        )}

                        <form
                            onSubmit={submitAllocation}
                            className="grid gap-3 rounded-lg bg-slate-50 p-4 md:grid-cols-[1fr_1fr_auto]"
                        >
                            <label className="text-sm font-medium text-slate-700">
                                Resource
                                <select
                                    required
                                    value={allocationForm.resource_id}
                                    onChange={(event) =>
                                        setAllocationForm((current) => ({
                                            ...current,
                                            resource_id: event.target.value,
                                        }))
                                    }
                                    className={inputClass}
                                >
                                    <option value="">Choose resource</option>
                                    {resources.map((resource) => (
                                        <option
                                            key={resource.id}
                                            value={resource.id}
                                            disabled={!resource.quantity_available}
                                        >
                                            {resource.name} — Available: {resource.quantity_available}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            <label className="text-sm font-medium text-slate-700">
                                Quantity
                                <input
                                    required
                                    type="number"
                                    min="1"
                                    step="1"
                                    value={allocationForm.quantity}
                                    onChange={(event) =>
                                        setAllocationForm((current) => ({
                                            ...current,
                                            quantity: event.target.value,
                                        }))
                                    }
                                    className={inputClass}
                                />
                            </label>

                            <button
                                disabled={saving || !selectedMissionId}
                                className={`${buttonClass} self-end bg-blue-600 text-white hover:bg-blue-700`}
                            >
                                <Truck size={16} />
                                Allocate
                            </button>
                        </form>

                        <h3 className="mb-3 mt-6 font-semibold text-slate-800">
                            Mission Allocation History
                        </h3>

                        {!selectedMissionId ? (
                            <EmptyMessage>Select an active mission to view its allocations.</EmptyMessage>
                        ) : allocationLoading ? (
                            <p className="text-sm text-slate-500">Loading allocations...</p>
                        ) : allocations.length === 0 ? (
                            <EmptyMessage>No allocations found for this mission.</EmptyMessage>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[650px] text-left text-sm">
                                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                        <tr>
                                            <th className="p-3">Allocation ID</th>
                                            <th className="p-3">Resource</th>
                                            <th className="p-3">Quantity</th>
                                            <th className="p-3">Allocated At</th>
                                            <th className="p-3">Returned At</th>
                                            <th className="p-3">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {allocations.map((allocation) => {
                                            const resource = resources.find(
                                                (item) => item.id === allocation.resource_id
                                            );

                                            return (
                                                <tr key={allocation.id}>
                                                    <td className="p-3">#{allocation.id}</td>
                                                    <td className="p-3 font-medium">
                                                        {resource?.name || `Resource #${allocation.resource_id}`}
                                                    </td>
                                                    <td className="p-3">{allocation.quantity}</td>
                                                    <td className="p-3">{formatDate(allocation.allocated_at)}</td>
                                                    <td className="p-3">
                                                        {allocation.returned_at
                                                            ? formatDate(allocation.returned_at)
                                                            : "Not returned"}
                                                    </td>
                                                    <td className="p-3">
                                                        {allocation.returned_at ? (
                                                            <StatusBadge value="AVAILABLE" />
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                disabled={saving}
                                                                onClick={() => returnAllocation(allocation.id)}
                                                                className="inline-flex items-center gap-1 rounded-lg border border-green-200 px-3 py-2 text-xs font-semibold text-green-700 hover:bg-green-50"
                                                            >
                                                                <RotateCcw size={14} />
                                                                Return
                                                            </button>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </div>
            )}

            {activeTab === "shelters" && (
                <div className="space-y-6">
                    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="text-lg font-bold text-slate-900">
                                    Shelter Directory
                                </h2>
                                <p className="text-sm text-slate-500">
                                    Manage simulated emergency shelter information.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={openNewShelterForm}
                                className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}
                            >
                                <Plus size={16} />
                                Add Shelter
                            </button>
                        </div>

                        {showShelterForm && (
                            <form
                                onSubmit={submitShelterForm}
                                className="mb-6 space-y-4 rounded-xl border border-blue-200 bg-blue-50/50 p-4"
                            >
                                <div className="flex items-center justify-between">
                                    <h3 className="font-semibold text-slate-800">
                                        {editingShelterId ? "Edit Shelter" : "Create Simulated Shelter"}
                                    </h3>
                                    <button
                                        type="button"
                                        onClick={() => setShowShelterForm(false)}
                                        className="text-slate-500 hover:text-red-600"
                                    >
                                        <X size={19} />
                                    </button>
                                </div>

                                <div className="grid gap-4 md:grid-cols-2">
                                    <label className="text-sm font-medium text-slate-700">
                                        Shelter Name *
                                        <input
                                            required
                                            minLength={2}
                                            name="name"
                                            value={shelterForm.name}
                                            onChange={handleShelterFormChange}
                                            className={inputClass}
                                        />
                                    </label>

                                    <label className="text-sm font-medium text-slate-700">
                                        Address
                                        <input
                                            name="address"
                                            value={shelterForm.address}
                                            onChange={handleShelterFormChange}
                                            className={inputClass}
                                        />
                                    </label>

                                    <label className="text-sm font-medium text-slate-700">
                                        Latitude
                                        <input
                                            type="number"
                                            step="any"
                                            min="-90"
                                            max="90"
                                            name="latitude"
                                            value={shelterForm.latitude}
                                            onChange={handleShelterFormChange}
                                            className={inputClass}
                                        />
                                    </label>

                                    <label className="text-sm font-medium text-slate-700">
                                        Longitude
                                        <input
                                            type="number"
                                            step="any"
                                            min="-180"
                                            max="180"
                                            name="longitude"
                                            value={shelterForm.longitude}
                                            onChange={handleShelterFormChange}
                                            className={inputClass}
                                        />
                                    </label>

                                    <label className="text-sm font-medium text-slate-700">
                                        Total Capacity *
                                        <input
                                            required
                                            type="number"
                                            min="0"
                                            step="1"
                                            name="capacity"
                                            value={shelterForm.capacity}
                                            onChange={handleShelterFormChange}
                                            className={inputClass}
                                        />
                                    </label>

                                    <label className="text-sm font-medium text-slate-700">
                                        Available Capacity
                                        <input
                                            type="number"
                                            min="0"
                                            step="1"
                                            name="available_capacity"
                                            value={shelterForm.available_capacity}
                                            onChange={handleShelterFormChange}
                                            placeholder="Defaults to total capacity"
                                            className={inputClass}
                                        />
                                    </label>

                                    <label className="text-sm font-medium text-slate-700">
                                        Contact Phone
                                        <input
                                            name="contact_phone"
                                            value={shelterForm.contact_phone}
                                            onChange={handleShelterFormChange}
                                            className={inputClass}
                                        />
                                    </label>

                                    <label className="text-sm font-medium text-slate-700">
                                        Status
                                        <select
                                            name="status"
                                            value={shelterForm.status}
                                            onChange={handleShelterFormChange}
                                            className={inputClass}
                                        >
                                            <option value="OPEN">OPEN</option>
                                            <option value="FULL">FULL</option>
                                            <option value="CLOSED">CLOSED</option>
                                        </select>
                                    </label>
                                </div>

                                <p className="text-xs text-blue-700">
                                    This application records shelters as simulated demo data.
                                </p>

                                <button
                                    disabled={saving}
                                    className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}
                                >
                                    {saving ? "Saving..." : editingShelterId ? "Update Shelter" : "Create Shelter"}
                                </button>
                            </form>
                        )}

                        {shelters.length === 0 ? (
                            <EmptyMessage>No shelters found.</EmptyMessage>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[750px] text-left text-sm">
                                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                        <tr>
                                            <th className="p-3">Shelter</th>
                                            <th className="p-3">Address</th>
                                            <th className="p-3">Capacity</th>
                                            <th className="p-3">Available</th>
                                            <th className="p-3">Status</th>
                                            <th className="p-3">Type</th>
                                            <th className="p-3">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {shelters.map((shelter) => (
                                            <tr key={shelter.id}>
                                                <td className="p-3 font-semibold text-slate-800">
                                                    {shelter.name}
                                                </td>
                                                <td className="p-3">{shelter.address || "—"}</td>
                                                <td className="p-3">{shelter.capacity}</td>
                                                <td className="p-3 font-semibold">
                                                    {shelter.available_capacity}
                                                </td>
                                                <td className="p-3">
                                                    <StatusBadge value={shelter.status} />
                                                </td>
                                                <td className="p-3">
                                                    {shelter.is_simulated ? "Simulated" : "Unspecified"}
                                                </td>
                                                <td className="p-3">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditShelterForm(shelter)}
                                                        className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                                                    >
                                                        <Pencil size={14} />
                                                        Edit
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>

                    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                        <h2 className="text-lg font-bold text-slate-900">
                            Shelter Capacity Management
                        </h2>
                        <p className="mb-4 text-sm text-slate-500">
                            Update available capacity and record the reason in the history.
                        </p>

                        <label className="mb-4 block text-sm font-medium text-slate-700">
                            Select Shelter
                            <select
                                value={selectedShelterId}
                                onChange={(event) => setSelectedShelterId(event.target.value)}
                                className={inputClass}
                            >
                                <option value="">Choose shelter</option>
                                {shelters.map((shelter) => (
                                    <option key={shelter.id} value={shelter.id}>
                                        #{shelter.id} - {shelter.name}
                                    </option>
                                ))}
                            </select>
                        </label>

                        {selectedShelter && (
                            <>
                                <div className="mb-4 grid gap-3 sm:grid-cols-3">
                                    <div className="rounded-lg bg-slate-50 p-4">
                                        <p className="text-xs text-slate-500">Total Capacity</p>
                                        <p className="mt-1 text-2xl font-bold">
                                            {selectedShelter.capacity}
                                        </p>
                                    </div>
                                    <div className="rounded-lg bg-slate-50 p-4">
                                        <p className="text-xs text-slate-500">Available Capacity</p>
                                        <p className="mt-1 text-2xl font-bold">
                                            {selectedShelter.available_capacity}
                                        </p>
                                    </div>
                                    <div className="rounded-lg bg-slate-50 p-4">
                                        <p className="text-xs text-slate-500">Current Status</p>
                                        <div className="mt-2">
                                            <StatusBadge value={selectedShelter.status} />
                                        </div>
                                    </div>
                                </div>

                                <form
                                    onSubmit={submitCapacityUpdate}
                                    className="grid gap-4 rounded-lg bg-slate-50 p-4 md:grid-cols-2"
                                >
                                    <label className="text-sm font-medium text-slate-700">
                                        New Available Capacity
                                        <input
                                            required
                                            type="number"
                                            min="0"
                                            max={selectedShelter.capacity}
                                            step="1"
                                            value={capacityForm.available_capacity}
                                            onChange={(event) =>
                                                setCapacityForm((current) => ({
                                                    ...current,
                                                    available_capacity: event.target.value,
                                                }))
                                            }
                                            className={inputClass}
                                        />
                                    </label>

                                    <label className="text-sm font-medium text-slate-700">
                                        New Status
                                        <select
                                            value={capacityForm.status}
                                            onChange={(event) =>
                                                setCapacityForm((current) => ({
                                                    ...current,
                                                    status: event.target.value,
                                                }))
                                            }
                                            className={inputClass}
                                        >
                                            <option value="OPEN">OPEN</option>
                                            <option value="FULL">FULL</option>
                                            <option value="CLOSED">CLOSED</option>
                                        </select>
                                    </label>

                                    <label className="text-sm font-medium text-slate-700 md:col-span-2">
                                        Remarks
                                        <textarea
                                            rows={2}
                                            value={capacityForm.remarks}
                                            onChange={(event) =>
                                                setCapacityForm((current) => ({
                                                    ...current,
                                                    remarks: event.target.value,
                                                }))
                                            }
                                            placeholder="Reason for capacity update..."
                                            className={inputClass}
                                        />
                                    </label>

                                    {capacityError && (
                                        <div className="md:col-span-2 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                                            <AlertCircle size={18} className="mt-0.5 shrink-0" />
                                            <span>{capacityError}</span>
                                        </div>
                                    )}

                                    <div className="md:col-span-2">
                                        <button
                                            type="submit"
                                            disabled={saving}
                                            className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}
                                        >
                                            {saving ? "Updating..." : "Update Capacity"}
                                        </button>
                                    </div>
                                </form>
                            </>
                        )}

                        <div className="mt-6">
                            <h3 className="mb-3 flex items-center gap-2 font-semibold text-slate-800">
                                <History size={18} />
                                Shelter Capacity History
                            </h3>

                            {!selectedShelterId ? (
                                <EmptyMessage>Select a shelter to view its update history.</EmptyMessage>
                            ) : historyLoading ? (
                                <p className="text-sm text-slate-500">Loading history...</p>
                            ) : shelterHistory.length === 0 ? (
                                <EmptyMessage>No capacity update history found.</EmptyMessage>
                            ) : (
                                <div className="space-y-3">
                                    {shelterHistory.map((record) => (
                                        <div
                                            key={record.id}
                                            className="rounded-lg border border-slate-200 p-4"
                                        >
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <p className="font-semibold text-slate-800">
                                                    Available capacity: {record.available_capacity}
                                                </p>
                                                <StatusBadge value={record.status} />
                                            </div>
                                            <p className="mt-2 text-xs text-slate-500">
                                                Updated: {formatDate(record.created_at)}
                                                {" · "}
                                                Administrator ID: {record.updated_by ?? "Not available"}
                                            </p>
                                            <p className="mt-2 text-sm text-slate-600">
                                                {record.remarks || "No remarks provided."}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </section>
                </div>
            )}
        </div>
    );
}
