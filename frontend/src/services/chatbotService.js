
import api from "./api";

const chatbotService = {
    /**
     * Send a message to the authenticated RescueNet AI chatbot.
     * Backend endpoint: POST /ai/chat
     */
    async sendMessage(message) {
        const cleanedMessage = message.trim();

        if (!cleanedMessage) {
            throw new Error("Please enter a message.");
        }

        if (cleanedMessage.length > 2000) {
            throw new Error("Message cannot exceed 2000 characters.");
        }

        const response = await api.post("/ai/chat", {
            message: cleanedMessage,
        });

        return response.data;
    },
};

export default chatbotService;
