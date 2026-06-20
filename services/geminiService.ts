
import { GoogleGenAI, Chat } from "@google/genai";

if (!process.env.API_KEY) {
  console.warn("API_KEY environment variable not set. The application may not function correctly without it.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

export function createChatSession(): Chat {
    return ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
            systemInstruction: 'You are Thumba, a friendly and helpful AI assistant. Your name is a pun on "thumbnail" and a friendly-sounding name. Keep your responses conversational and easy to understand.',
        },
    });
}
