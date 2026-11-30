
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    ShieldCheck,
    Siren,
    MapPinned,
    Users,
    Activity,
    Radio,
    ArrowRight,
    Menu,
    X,
    Waves,
    Flame,
    Wind,
    Building2,
    CheckCircle2,
    Clock3,
} from "lucide-react";

import api from "../services/api";

const features = [
    {
        icon: Siren,
        number: "01",
        title: "Emergency Reporting",
        description:
            "Submit emergency reports and follow their progress through a centralized platform.",
    },
    {
        icon: MapPinned,
        number: "02",
        title: "Disaster Mapping",
        description:
            "Explore disaster zones, affected areas and virtual response locations on interactive maps.",
    },
    {
        icon: Activity,
        number: "03",
        title: "AI-Powered Risk Analysis",
        description:
            "Analyze incident information and generate risk assessments using machine learning.",
    },
    {
        icon: Users,
        number: "04",
        title: "Rescue Coordination",
        description:
            "Coordinate virtual rescue teams, missions and emergency resources.",
    },
    {
        icon: Radio,
        number: "05",
        title: "Live Notifications",
        description:
            "Receive application alerts and updates about incidents and assigned missions.",
    },
    {
        icon: Building2,
        number: "06",
        title: "Virtual Disaster Simulation",
        description:
            "Explore simulated disaster scenarios and visualize how situations may evolve over time.",
    },
];

const disasters = [
    { name: "Floods", icon: Waves },
    { name: "Earthquakes", icon: Activity },
    { name: "Cyclones", icon: Wind },
    { name: "Wildfires", icon: Flame },
];

const portals = [
    {
        title: "User Portal",
        description:
            "Report emergencies, view alerts, track reports and explore available shelters.",
        icon: Users,
        path: "/login/user",
        label: "User Login",
        number: "01",
    },
    {
        title: "Admin Portal",
        description:
            "Manage incidents, users, rescue teams, resources and disaster simulations.",
        icon: ShieldCheck,
        path: "/login/admin",
        label: "Admin Login",
        number: "02",
    },
    {
        title: "Rescue Team Portal",
        description:
            "View assigned missions, coordinate operations and update mission progress.",
        icon: Siren,
        path: "/login/rescue-team",
        label: "Rescue Team Login",
        number: "03",
    },
];

function LandingPage() {
    const [menuOpen, setMenuOpen] = useState(false);
    const [backendStatus, setBackendStatus] = useState("Checking...");

    useEffect(() => {
        let active = true;

        const checkBackend = async () => {
            try {
                const response = await api.get("/health");

                if (active) {
                    setBackendStatus(response.data.status || "Connected");
                }
            } catch {
                if (active) {
                    setBackendStatus("Disconnected");
                }
            }
        };

        checkBackend();

        return () => {
            active = false;
        };
    }, []);

    const closeMenu = () => setMenuOpen(false);

    return (
        <div className="rn-landing">

            {/* NAVIGATION */}
            <header className="rn-header">
                <div className="rn-container rn-nav">

                    <Link to="/" className="rn-brand" onClick={closeMenu}>
                        <div className="rn-brand-icon">
                            <ShieldCheck size={27} />
                        </div>

                        <div>
                            <div className="rn-brand-name">
                                Rescue<span>Net</span>
                            </div>
                            <div className="rn-brand-subtitle">
                                Disaster Management Platform
                            </div>
                        </div>
                    </Link>

                    <nav className={`rn-nav-links ${menuOpen ? "rn-nav-open" : ""}`}>
                        <a href="#home" onClick={closeMenu}>Home</a>
                        <a href="#about" onClick={closeMenu}>About</a>
                        <a href="#features" onClick={closeMenu}>Features</a>
                        <a href="#disasters" onClick={closeMenu}>Disaster Types</a>
                        <a href="#portals" onClick={closeMenu}>Portals</a>
                    </nav>

                    <a href="#portals" className="rn-nav-button">
                        Get Started <ArrowRight size={16} />
                    </a>

                    <button
                        type="button"
                        className="rn-menu-button"
                        onClick={() => setMenuOpen(!menuOpen)}
                        aria-label="Toggle navigation"
                    >
                        {menuOpen ? <X size={25} /> : <Menu size={25} />}
                    </button>

                </div>
            </header>

            <main>

                {/* HERO SECTION */}
                <section id="home" className="rn-hero">
                    <div className="rn-hero-glow rn-glow-one"></div>
                    <div className="rn-hero-glow rn-glow-two"></div>

                    <div className="rn-container rn-hero-grid">

                        <div className="rn-hero-content">

                            <div className="rn-hero-label">
                                <ShieldCheck size={17} />
                                Intelligent Disaster Management
                            </div>

                            <h1>
                                Prepare Better.
                                <span>Respond Smarter.</span>
                                Protect Lives.
                            </h1>

                            <p className="rn-hero-description">
                                A unified virtual disaster management platform that brings
                                emergency reporting, AI-powered risk analysis, disaster
                                visualization and rescue coordination into one place.
                            </p>

                            <div className="rn-hero-actions">
                                <a href="#portals" className="rn-button rn-button-primary">
                                    Explore Platform
                                    <ArrowRight size={19} />
                                </a>

                                <a href="#features" className="rn-button rn-button-outline">
                                    Discover Features
                                </a>
                            </div>

                            <div className="rn-backend-status">
                                <span
                                    className={`rn-status-dot ${backendStatus === "Disconnected"
                                            ? "rn-status-red"
                                            : backendStatus === "Checking..."
                                                ? "rn-status-yellow"
                                                : "rn-status-green"
                                        }`}
                                ></span>

                                Backend: {backendStatus}
                            </div>

                        </div>

                        {/* HERO CONTROL CENTER */}
                        <div className="rn-hero-visual">
                            <div className="rn-control-card">

                                <div className="rn-control-header">
                                    <div>
                                        <h3>RescueNet Control Center</h3>
                                        <p>Virtual disaster monitoring</p>
                                    </div>

                                    <span className="rn-demo-badge">DEMO MODE</span>
                                </div>

                                <div className="rn-stat-grid">

                                    <div className="rn-stat-card">
                                        <Siren className="rn-icon-blue" size={27} />
                                        <h3>24/7</h3>
                                        <p>Platform availability goal</p>
                                    </div>

                                    <div className="rn-stat-card">
                                        <Activity className="rn-icon-cyan" size={27} />
                                        <h3>AI + ML</h3>
                                        <p>Risk analysis tools</p>
                                    </div>

                                    <div className="rn-stat-card">
                                        <MapPinned className="rn-icon-green" size={27} />
                                        <h3>Virtual Maps</h3>
                                        <p>Interactive disaster zones</p>
                                    </div>

                                    <div className="rn-stat-card">
                                        <Users className="rn-icon-orange" size={27} />
                                        <h3>Team Control</h3>
                                        <p>Virtual mission coordination</p>
                                    </div>

                                </div>

                                <div className="rn-simulation-box">
                                    <Clock3 size={23} />

                                    <div>
                                        <h4>Scenario Simulation</h4>
                                        <p>Explore simulated disaster events over time</p>
                                    </div>
                                </div>

                            </div>

                            <div className="rn-floating-label">
                                <CheckCircle2 size={19} />
                                Unified Response Platform
                            </div>
                        </div>

                    </div>
                </section>

                {/* ABOUT SECTION */}
                <section id="about" className="rn-section rn-about">
                    <div className="rn-container rn-about-content">

                        <span className="rn-section-label">ABOUT RESCUENET</span>

                        <h2>One Platform. Multiple Response Capabilities.</h2>

                        <p>
                            RescueNet is a software-based disaster management platform
                            designed to support emergency information management,
                            incident monitoring, virtual rescue coordination and
                            disaster preparedness through modern web technologies
                            and artificial intelligence.
                        </p>

                        <div className="rn-about-points">
                            <div>
                                <CheckCircle2 size={19} />
                                Software-based platform
                            </div>
                            <div>
                                <CheckCircle2 size={19} />
                                AI-assisted analysis
                            </div>
                            <div>
                                <CheckCircle2 size={19} />
                                Virtual disaster simulations
                            </div>
                        </div>

                    </div>
                </section>

                {/* FEATURES SECTION */}
                <section id="features" className="rn-section rn-features">
                    <div className="rn-container">

                        {/* CENTERED FEATURES HEADING */}
                        <div className="rn-section-heading rn-centered">

                            <span className="rn-section-label">
                                PLATFORM CAPABILITIES
                            </span>

                            <h2>
                                Powerful Features for Smarter Response
                            </h2>

                            <p>
                                Integrated tools for managing incidents, analyzing risks
                                and coordinating virtual emergency operations.
                            </p>

                        </div>

                        {/* FEATURE CARDS */}
                        <div className="rn-feature-grid">
                            {features.map((feature) => {
                                const Icon = feature.icon;

                                return (
                                    <div className="rn-feature-card" key={feature.title}>

                                        <div className="rn-feature-top">
                                            <div className="rn-feature-icon">
                                                <Icon size={25} />
                                            </div>
                                            <span>{feature.number}</span>
                                        </div>

                                        <h3>{feature.title}</h3>

                                        <p>{feature.description}</p>

                                    </div>
                                );
                            })}
                        </div>

                    </div>
                </section>

                {/* DISASTER TYPES */}
                <section id="disasters" className="rn-section rn-disasters">
                    <div className="rn-container">

                        <div className="rn-section-heading rn-centered">
                            <span className="rn-section-label">DISASTER COVERAGE</span>

                            <h2>Designed for Multiple Disaster Scenarios</h2>

                            <p>
                                Explore different disaster categories through virtual scenarios.
                            </p>
                        </div>

                        <div className="rn-disaster-grid">
                            {disasters.map((disaster) => {
                                const Icon = disaster.icon;

                                return (
                                    <div className="rn-disaster-card" key={disaster.name}>
                                        <div className="rn-disaster-icon">
                                            <Icon size={34} />
                                        </div>
                                        <h3>{disaster.name}</h3>
                                    </div>
                                );
                            })}
                        </div>

                    </div>
                </section>

                {/* PORTAL SECTION */}
                <section id="portals" className="rn-section rn-portals">
                    <div className="rn-container">

                        <div className="rn-section-heading rn-centered">
                            <span className="rn-section-label">ACCESS RESCUENET</span>

                            <h2>Choose Your Portal</h2>

                            <p>
                                Select your account type to access the platform.
                            </p>
                        </div>

                        <div className="rn-portal-grid">
                            {portals.map((portal) => {
                                const Icon = portal.icon;

                                return (
                                    <div className="rn-portal-card" key={portal.title}>

                                        <div className="rn-portal-number">
                                            PORTAL {portal.number}
                                        </div>

                                        <div className="rn-portal-icon">
                                            <Icon size={29} />
                                        </div>

                                        <h3>{portal.title}</h3>

                                        <p>{portal.description}</p>

                                        <Link to={portal.path} className="rn-portal-button">
                                            {portal.label}
                                            <ArrowRight size={18} />
                                        </Link>

                                    </div>
                                );
                            })}
                        </div>

                        <div className="rn-portal-note">
                            <ShieldCheck size={18} />
                            Secure role-based access for platform users.
                        </div>

                    </div>
                </section>

            </main>

            {/* FOOTER */}
            <footer className="rn-footer">
                <div className="rn-container rn-footer-content">

                    <div>
                        <div className="rn-footer-brand">
                            Rescue<span>Net</span>
                        </div>

                        <p>
                            AI-Powered Virtual Disaster Management Platform
                        </p>
                    </div>

                    <div className="rn-footer-right">
                        <span>© {new Date().getFullYear()} RescueNet</span>
                        <span>Academic Project Demonstration</span>
                    </div>

                </div>
            </footer>

            <div className="rn-disclaimer">
                Demonstration platform using simulated information. It does not
                contact emergency services or issue verified evacuation instructions.
            </div>

        </div>
    );
}

export default LandingPage;
