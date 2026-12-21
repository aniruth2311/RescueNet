
import { useEffect, useRef, useState } from "react";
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

    const messagesEndRef = useRef(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "end",
        });
    }, [messages, loading]);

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
            <div className="mt-4 w-full space-y-3">
                <div className="rounded-xl border-2 border-red-300 bg-red-50 p-3 text-red-900 sm:p-4">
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
                                <PhoneCall size={18} className="shrink-0" />
                                Emergency assistance — India
                            </div>

                            <p className="mt-1 text-sm leading-5">
                                If anyone is in immediate danger, call
                                emergency services.
                            </p>

                            <a
                                href="tel:112"
                                className="mt-3 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-3 font-bold text-white transition duration-200 hover:bg-red-700 active:scale-95"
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
                                <p className="mt-1 leading-5">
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
                                <p className="mt-1 leading-5">
                                    Avoid hazardous areas and untrained rescue
                                    operations. Follow official instructions
                                    and contact trained responders.
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                {safety.warnings?.length > 0 && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 sm:p-4">
                        <strong>Additional safety guidance</strong>

                        <ul className="mt-2 list-disc space-y-2 pl-5">
                            {safety.warnings.map((warning, index) => (
                                <li key={index}>{warning}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {safety.human_review_required && (
                    <div className="flex items-start gap-2 rounded-xl border border-orange-300 bg-orange-50 p-3 text-sm text-orange-900 sm:p-4">
                        <ShieldCheck
                            size={20}
                            className="mt-0.5 shrink-0"
                        />
                        <div>
                            <strong>Human review required</strong>
                            <p className="mt-1 leading-5">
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
        <main className="mx-auto w-full max-w-6xl space-y-5 px-3 py-4 sm:space-y-6 sm:px-5 sm:py-6 lg:px-6">

            {/* PAGE HEADER */}
            <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                    <div className="shrink-0 rounded-xl bg-blue-600 p-3 text-white shadow-md shadow-blue-200">
                        <Bot size={26} />
                    </div>

                    <div className="min-w-0">
                        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                            RescueNet AI Assistant
                        </h1>

                        <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                            Disaster safety and preparedness assistant
                        </p>
                    </div>
                </div>

                <div className="flex w-fit items-center gap-2 rounded-full border border-green-200 bg-green-50 px-3 py-2 text-xs font-medium text-green-700">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
                    Local AI Assistant
                </div>
            </header>

            {/* QUICK SUGGESTIONS */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow duration-300 hover:shadow-md sm:p-5">
                <div className="mb-4">
                    <div className="flex items-center gap-2">
                        <Sparkles className="shrink-0 text-blue-600" size={20} />

                        <h2 className="font-semibold text-slate-800">
                            Explore Disaster Topics
                        </h2>
                    </div>

                    <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                        Select a topic to prepare a question for RescueNet AI.
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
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
                                className="group flex min-h-24 min-w-0 flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-center transition duration-200 hover:-translate-y-1 hover:border-blue-400 hover:bg-blue-50 hover:shadow-sm active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Icon
                                    size={23}
                                    className="text-blue-600 transition-transform duration-200 group-hover:scale-110"
                                />

                                <span className="text-xs font-medium leading-5 text-slate-700 sm:text-sm">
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
                <div className="flex flex-col gap-2 border-b border-slate-200 bg-slate-50 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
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
                <div
                    aria-live="polite"
                    aria-label="Chat messages"
                    className="h-[420px] space-y-4 overflow-y-auto overscroll-contain bg-white p-3 sm:h-[500px] sm:p-5 lg:h-[560px]"
                >
                    {messages.map((message) => (
                        <div
                            key={message.id}
                            className={`flex w-full items-start gap-2 sm:gap-3 ${message.role === "user"
                                    ? "flex-row-reverse"
                                    : ""
                                }`}
                        >
                            <div
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full sm:h-9 sm:w-9 ${message.role === "user"
                                        ? "bg-blue-600 text-white"
                                        : "bg-slate-100 text-blue-700"
                                    }`}
                            >
                                {message.role === "user" ? (
                                    <User size={17} />
                                ) : (
                                    <Bot size={18} />
                                )}
                            </div>

                            <div
                                className={`max-w-[88%] min-w-0 rounded-2xl p-3 text-sm leading-6 shadow-sm sm:max-w-[82%] sm:p-4 ${message.role === "user"
                                        ? "whitespace-pre-wrap break-words bg-blue-600 text-white"
                                        : "min-w-0 bg-slate-100 text-slate-800"
                                    }`}
                            >
                                <div className="whitespace-pre-wrap break-words">
                                    {message.content}
                                </div>

                                {message.role === "assistant" &&
                                    getSafetyAlert(message.safety)}
                            </div>
                        </div>
                    ))}

                    {/* LOADING INDICATOR */}
                    {loading && (
                        <div className="flex items-center gap-3 text-sm text-slate-500">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-blue-700">
                                <Bot size={18} />
                            </div>

                            <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-3">
                                <span>RescueNet AI is responding</span>
                                <span className="flex gap-1">
                                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500" />
                                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500 [animation-delay:150ms]" />
                                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500 [animation-delay:300ms]" />
                                </span>
                            </div>
                        </div>
                    )}

                    <div ref={messagesEndRef} />
                </div>

                {/* ERROR MESSAGE */}
                {error && (
                    <div
                        role="alert"
                        className="border-t border-red-200 bg-red-50 px-3 py-3 text-sm text-red-700 sm:px-5"
                    >
                        <div className="flex items-start gap-2">
                            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                            <span className="break-words">{error}</span>
                        </div>
                    </div>
                )}

                {/* MESSAGE INPUT */}
                <form
                    onSubmit={handleSendMessage}
                    className="flex flex-col gap-2 border-t border-slate-200 bg-slate-50 p-3 sm:flex-row sm:gap-3 sm:p-4"
                >
                    <input
                        type="text"
                        value={input}
                        onChange={(event) => setInput(event.target.value)}
                        placeholder="Ask about disaster safety..."
                        maxLength={2000}
                        aria-label="Type your message"
                        className="min-h-12 min-w-0 w-full flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition duration-200 placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-auto"
                        disabled={loading}
                    />

                    <button
                        type="submit"
                        disabled={loading || !input.trim()}
                        className="flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-medium text-white shadow-sm transition duration-200 hover:bg-blue-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                        <Send size={18} />
                        Send
                    </button>
                </form>

                <div className="border-t border-slate-100 px-3 py-2 text-right text-xs text-slate-400 sm:px-5">
                    {input.length}/2000 characters
                </div>
            </section>

            {/* DISCLAIMER */}
            <footer className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center text-xs leading-5 text-slate-500 sm:px-6">
                <div className="mb-1 flex items-center justify-center gap-2 font-semibold text-slate-600">
                    <ShieldCheck size={15} />
                    Important Safety Notice
                </div>

                RescueNet AI provides general educational guidance only.
                It is not a substitute for professional emergency assessment.
                Follow official emergency-service instructions.
                In India, call 112 for immediate emergencies.
            </footer>
        </main>
    );
}
