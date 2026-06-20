import { Message, Sender, HistoryListItem } from '../types';

const HISTORY_INDEX_KEY = 'thumba_chat_history_index';
const CONVERSATION_PREFIX = 'thumba_chat_conv_';

export function getHistoryList(): HistoryListItem[] {
    try {
        const indexJson = localStorage.getItem(HISTORY_INDEX_KEY);
        if (!indexJson) return [];
        const index = JSON.parse(indexJson) as HistoryListItem[];
        // Sort by timestamp descending (newest first)
        return index.sort((a, b) => b.timestamp - a.timestamp);
    } catch (error) {
        console.error("Error getting history list:", error);
        return [];
    }
}

export function saveConversation(id: string, messages: Message[]): void {
    try {
        const historyList = getHistoryList();
        const existingIndex = historyList.findIndex(item => item.id === id);

        const firstUserMessage = messages.find(m => m.sender === Sender.User)?.text;
        const title = firstUserMessage ? firstUserMessage.substring(0, 40) + (firstUserMessage.length > 40 ? '...' : '') : 'New Chat';
        
        const conversationItem = {
            id,
            title,
            timestamp: Date.now(),
        };

        if (existingIndex > -1) {
            historyList[existingIndex].timestamp = conversationItem.timestamp;
            historyList[existingIndex].title = title;
        } else {
            historyList.unshift(conversationItem);
        }

        localStorage.setItem(HISTORY_INDEX_KEY, JSON.stringify(historyList));
        localStorage.setItem(`${CONVERSATION_PREFIX}${id}`, JSON.stringify(messages));
    } catch (error) {
        console.error("Error saving conversation:", error);
    }
}


export function getConversation(id: string): Message[] | null {
    try {
        const messagesJson = localStorage.getItem(`${CONVERSATION_PREFIX}${id}`);
        if (!messagesJson) return null;
        return JSON.parse(messagesJson) as Message[];
    } catch (error) {
        console.error("Error getting conversation:", error);
        return null;
    }
}

export function deleteConversation(id: string): HistoryListItem[] {
     try {
        let historyList = getHistoryList();
        historyList = historyList.filter(item => item.id !== id);
        localStorage.setItem(HISTORY_INDEX_KEY, JSON.stringify(historyList));
        localStorage.removeItem(`${CONVERSATION_PREFIX}${id}`);
        return historyList;
    } catch (error) {
        console.error("Error deleting conversation:", error);
        return getHistoryList();
    }
}

export function clearAllHistory(): void {
    try {
        const historyList = getHistoryList();
        for (const item of historyList) {
            localStorage.removeItem(`${CONVERSATION_PREFIX}${item.id}`);
        }
        localStorage.removeItem(HISTORY_INDEX_KEY);
    } catch (error) {
        console.error("Error clearing all history:", error);
    }
}
