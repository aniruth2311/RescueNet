
import { useState } from "react";
import {
    Bot,
    Send,
    ShieldCheck,
    Sparkles,
    User,
    Waves,
    Activity,
    Wind,
    Mountain,
    Flame,
    Building2,
    Factory,
    AlertTriangle,
    PhoneCall,
    Stethoscope,
    ShieldAlert,
} from "lucide-react";

import chatbotService from "../../services/chatbotService";

export default function ChatbotPage() {
    const [messages, setMessages] = useState([
        {
            id: 1,
            role: "assistant",
            content:
                "Hello! I am RescueNet AI, your disaster safety assistant. How can I help you today?",
        },
    ]);

    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const suggestions = [
        {
            label: "Flood Safety",
            question: "What safety precautions should I follow during a flood?",
            icon: Waves,
        },
        {
            label: "Earthquake",
            question: "What should I do during an earthquake?",
            icon: Activity,
        },
        {
            label: "Cyclone Safety",
            question: "How can I prepare for a cyclone?",
            icon: Wind,
        },
        {
            label: "Landslide",
            question: "What are the warning signs and safety precautions for landslides?",
            icon: Mountain,
        },
        {
            label: "Wildfire",
            question: "What should I do to stay safe during a wildfire?",
            icon: Flame,
        },
        {
            label: "Building Collapse",
            question: "What should I do if I am trapped after a building collapse?",
            icon: Building2,
        },
        {
            label: "Industrial Accident",
            question: "What safety precautions should I follow during an industrial accident?",
            icon: Factory,
        },
    ];

    const handleSendMessage = async (event) => {
        event.preventDefault();

        const message = input.trim();

        if (!message || loading) return;

        if (message.length > 2000) {
            setError("Message cannot exceed 2000 characters.");
            return;
        }

        const userMessage = {
            id: Date.now(),
            role: "user",
            content: message,
        };

        setMessages((previous) => [...previous, userMessage]);
        setInput("");
        setError("");
        setLoading(true);

        try {
            const response = await chatbotService.sendMessage(message);

            setMessages((previous) => [
                ...previous,
                {
                    id: Date.now() + 1,
                    role: "assistant",
                    content: response.answer,
                    safety: response.safety,
                    sources: response.sources,
                },
            ]);
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                err.message ||
                "Unable to connect to RescueNet AI."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleSuggestionClick = (question) => {
        if (loading) return;

        setInput(question);
        setError("");
    };

    const getSafetyAlert = (safety) => {
        if (!safety) return null;

        const hasEmergency =
            safety.emergency_detected ||
            safety.medical_emergency_detected ||
            safety.dangerous_action_detected;

        if (!hasEmergency) return null;

        return (
            <div className="mt-4 space-y-3">
                <div className="rounded-xl border-2 border-red-300 bg-red-50 p-4 text-red-900">
                    <div className="flex items-center gap-2">
                        <AlertTriangle size={21} className="shrink-0" />
                        <h3 className="font-bold">
                            Emergency Safety Alert
                        </h3>
                    </div>

                    <p className="mt-2 text-sm leading-6">
                        This message may involve an emergency or unsafe
                        situation. Prioritize personal safety and follow
                        official emergency-service instructions.
                    </p>

                    {safety.emergency_detected && (
                        <div className="mt-3 rounded-lg bg-white p-3">
                            <div className="flex items-center gap-2 font-semibold">
                                <PhoneCall size={18} />
                                Emergency assistance — India
                            </div>

                            <p className="mt-1 text-sm">
                                If anyone is in immediate danger, call
                                emergency services.
                            </p>

                            <a
                                href="tel:112"
                                className="mt-3 inline-flex items-center gap-2 rounded-lg bg-red-600 px-5 py-3 font-bold text-white transition hover:bg-red-700"
                            >
                                <PhoneCall size={18} />
                                Call 112
                            </a>
                        </div>
                    )}

                    {safety.medical_emergency_detected && (
                        <div className="mt-3 flex items-start gap-2 rounded-lg bg-white p-3 text-sm">
                            <Stethoscope
                                size={19}
                                className="mt-0.5 shrink-0"
                            />
                            <div>
                                <strong>Medical emergency detected</strong>
                                <p className="mt-1">
                                    Seek professional medical assistance
                                    immediately. Do not rely on this chatbot
                                    for diagnosis or treatment.
                                </p>
                            </div>
                        </div>
                    )}

                    {safety.dangerous_action_detected && (
                        <div className="mt-3 flex items-start gap-2 rounded-lg bg-white p-3 text-sm">
                            <ShieldAlert
                                size={19}
                                className="mt-0.5 shrink-0"
                            />
                            <div>
                                <strong>Potentially dangerous action</strong>
                                <p className="mt-1">
                                    Avoid hazardous areas and untrained rescue
                                    operations. Follow official instructions
                                    and contact trained responders.
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                {safety.warnings?.length > 0 && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
                        <strong>Additional safety guidance</strong>

                        <ul className="mt-2 list-disc space-y-2 pl-5">
                            {safety.warnings.map((warning, index) => (
                                <li key={index}>{warning}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {safety.human_review_required && (
                    <div className="flex items-start gap-2 rounded-xl border border-orange-300 bg-orange-50 p-4 text-sm text-orange-900">
                        <ShieldCheck
                            size={20}
                            className="mt-0.5 shrink-0"
                        />
                        <div>
                            <strong>Human review required</strong>
                            <p className="mt-1">
                                This chatbot cannot verify real-world
                                emergencies. Contact emergency services
                                or qualified responders for assistance.
                            </p>
                        </div>
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="mx-auto max-w-5xl space-y-6">

            {/* PAGE HEADER */}
            <header>
                <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-blue-600 p-3 text-white">
                        <Bot size={28} />
                    </div>

                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">
                            RescueNet AI Assistant
                        </h1>

                        <p className="text-sm text-slate-500">
                            Disaster safety and preparedness assistant
                        </p>
                    </div>
                </div>
            </header>

            {/* QUICK SUGGESTIONS */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4">
                    <div className="flex items-center gap-2">
                        <Sparkles className="text-blue-600" size={20} />

                        <h2 className="font-semibold text-slate-800">
                            Explore Disaster Topics
                        </h2>
                    </div>

                    <p className="mt-1 text-sm text-slate-500">
                        Select a topic to get started with RescueNet AI.
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                    {suggestions.map((suggestion) => {
                        const Icon = suggestion.icon;

                        return (
                            <button
                                key={suggestion.label}
                                type="button"
                                onClick={() =>
                                    handleSuggestionClick(suggestion.question)
                                }
                                disabled={loading}
                                className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center transition hover:border-blue-400 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Icon size={24} className="text-blue-600" />

                                <span className="text-sm font-medium text-slate-700">
                                    {suggestion.label}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </section>

            {/* CHAT SECTION */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

                {/* CHAT HEADER */}
                <div className="flex items-center justify-between border-b bg-slate-50 p-4">
                    <div className="flex items-center gap-2">
                        <Sparkles className="text-blue-600" size={20} />

                        <span className="font-semibold text-slate-800">
                            AI Chat
                        </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-green-700">
                        <ShieldCheck size={16} />
                        Educational guidance
                    </div>
                </div>

                {/* CHAT MESSAGES */}
                <div className="h-[500px] space-y-4 overflow-y-auto p-5">

                    {messages.map((message) => (
                        <div
                            key={message.id}
                            className={`flex gap-3 ${message.role === "user" ? "flex-row-reverse" : ""
                                }`}
                        >
                            <div
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${message.role === "user"
                                        ? "bg-blue-600 text-white"
                                        : "bg-slate-100 text-blue-700"
                                    }`}
                            >
                                {message.role === "user" ? (
                                    <User size={18} />
                                ) : (
                                    <Bot size={18} />
                                )}
                            </div>

                            <div
                                className={`max-w-[85%] whitespace-pre-wrap rounded-2xl p-4 text-sm leading-6 ${message.role === "user"
                                        ? "bg-blue-600 text-white"
                                        : "bg-slate-100 text-slate-800"
                                    }`}
                            >
                                {message.content}

                                {message.role === "assistant" &&
                                    getSafetyAlert(message.safety)}
                            </div>
                        </div>
                    ))}

                    {/* LOADING INDICATOR */}
                    {loading && (
                        <div className="flex items-center gap-3 text-sm text-slate-500">
                            <Bot size={20} />
                            RescueNet AI is responding...
                        </div>
                    )}
                </div>

                {/* ERROR MESSAGE */}
                {error && (
                    <div className="border-t border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {error}
                    </div>
                )}

                {/* MESSAGE INPUT */}
                <form
                    onSubmit={handleSendMessage}
                    className="flex gap-3 border-t p-4"
                >
                    <input
                        type="text"
                        value={input}
                        onChange={(event) => setInput(event.target.value)}
                        placeholder="Ask about floods, earthquakes, cyclone safety..."
                        maxLength={2000}
                        className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        disabled={loading}
                    />

                    <button
                        type="submit"
                        disabled={loading || !input.trim()}
                        className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Send size={18} />
                        Send
                    </button>
                </form>
            </section>

            {/* DISCLAIMER */}
            <p className="text-center text-xs text-slate-500">
                RescueNet AI provides general educational guidance only.
                It is not a substitute for professional emergency assessment.
                Follow official emergency-service instructions.
                In India, call 112 for immediate emergencies.
            </p>

        </div>
    );
}
