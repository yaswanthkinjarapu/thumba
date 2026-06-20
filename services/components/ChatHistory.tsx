import React from 'react';
import { HistoryListItem } from '../types';

const NewChatIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
    </svg>
);

const TrashIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className || "h-4 w-4"} viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z" clipRule="evenodd" />
    </svg>
);

interface ChatHistoryProps {
    isVisible: boolean;
    history: HistoryListItem[];
    activeConversationId: string | null;
    onLoadConversation: (id: string) => void;
    onDeleteConversation: (id: string) => void;
    onNewChat: () => void;
    onClearHistory: () => void;
}

const ChatHistory: React.FC<ChatHistoryProps> = ({
    isVisible,
    history,
    activeConversationId,
    onLoadConversation,
    onDeleteConversation,
    onNewChat,
    onClearHistory,
}) => {
    return (
        <aside className={`absolute top-0 left-0 h-full bg-gray-800 text-white w-64 transform transition-transform duration-300 ease-in-out z-20 ${isVisible ? 'translate-x-0' : '-translate-x-full'}`}>
            <div className="p-4 h-full flex flex-col">
                <button
                    onClick={onNewChat}
                    className="w-full flex items-center justify-center p-2 mb-4 rounded-lg bg-teal-500 hover:bg-teal-600 transition-colors font-semibold"
                >
                    <NewChatIcon />
                    New Chat
                </button>
                <div className="flex-1 overflow-y-auto pr-2 -mr-2">
                    <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">History</h2>
                    {history.length === 0 ? (
                        <p className="text-gray-500 text-sm">No past conversations.</p>
                    ) : (
                        <ul>
                            {history.map(item => (
                                <li key={item.id} className="group my-1">
                                    <div 
                                        onClick={() => onLoadConversation(item.id)}
                                        className={`flex justify-between items-center p-2 rounded-lg cursor-pointer transition-colors ${activeConversationId === item.id ? 'bg-gray-600' : 'hover:bg-gray-700'}`}
                                        aria-label={`Load conversation: ${item.title}`}
                                        role="button"
                                    >
                                        <p className="text-sm truncate flex-1 pr-2">{item.title}</p>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onDeleteConversation(item.id);
                                            }}
                                            className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 transition-opacity p-1 flex-shrink-0"
                                            aria-label={`Delete conversation: ${item.title}`}
                                        >
                                           <TrashIcon />
                                        </button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
                {history.length > 0 && (
                    <div className="pt-4 border-t border-gray-700">
                        <button
                            onClick={onClearHistory}
                            className="w-full flex items-center justify-center text-sm p-2 rounded-lg text-red-400 hover:bg-red-500 hover:text-white transition-colors"
                        >
                             <TrashIcon className="h-5 w-5 mr-2" />
                            Clear All History
                        </button>
                    </div>
                )}
            </div>
        </aside>
    );
};

export default ChatHistory;
