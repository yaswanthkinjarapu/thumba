import React, { useState, useEffect, useRef, useCallback } from 'react';
// FIX: Import `Part` type for multimodal chat messages instead of `Content`.
import type { Chat, Part } from '@google/genai';
import { createChatSession } from './services/geminiService';
import * as historyService from './services/historyService';
import { Message, Sender, HistoryListItem } from './types';
import ChatInput from './components/ChatInput';
import ChatMessage from './components/ChatMessage'; 
import ChatHistory from './components/ChatHistory';

// Type assertion for SpeechRecognition API for cross-browser compatibility
// FIX: Add comprehensive type definitions for the Web Speech API to resolve compilation errors.
declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }

  interface SpeechRecognition extends EventTarget {
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    start(): void;
    stop(): void;
    onstart: () => void;
    onend: () => void;
    onerror: (event: SpeechRecognitionErrorEvent) => void;
    onresult: (event: SpeechRecognitionEvent) => void;
  }

  interface SpeechRecognitionErrorEvent extends Event {
    error: string;
    message: string;
  }

  interface SpeechRecognitionEvent extends Event {
    results: SpeechRecognitionResultList;
    resultIndex: number;
  }

  interface SpeechRecognitionResultList {
    item(index: number): SpeechRecognitionResult;
    [index: number]: SpeechRecognitionResult;
    // FIX: Add readonly modifier to match DOM typings.
    readonly length: number;
  }

  interface SpeechRecognitionResult {
    [index: number]: SpeechRecognitionAlternative;
    // FIX: Add readonly modifier to match DOM typings.
    readonly isFinal: boolean;
  }

  interface SpeechRecognitionAlternative {
    // FIX: Add readonly modifier to match DOM typings.
    readonly transcript: string;
    // FIX: Add readonly modifier to match DOM typings.
    readonly confidence: number;
  }
}

const SpeakerLoudIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.858 12H3.737a1.737 1.737 0 00-1.737 1.737v.001c0 .958.779 1.737 1.737 1.737h2.121l4.286 4.286A1.737 1.737 0 0012 18.263V5.737a1.737 1.737 0 00-2.858-1.225L5.858 8.775H3.737A1.737 1.737 0 002 10.512v.001c0 .958.779 1.737 1.737 1.737h2.121" />
    </svg>
);

const SpeakerMuteIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5.858 12H3.737a1.737 1.737 0 00-1.737 1.737v.001c0 .958.779 1.737 1.737 1.737h2.121l4.286 4.286A1.737 1.737 0 0012 18.263V5.737a1.737 1.737 0 00-2.858-1.225L5.858 8.775H3.737A1.737 1.737 0 002 10.512v.001c0 .958.779 1.737 1.737 1.737h2.121M17 14l4-4m0 4l-4-4" />
    </svg>
);

const NewChatIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
    </svg>
);

const HistoryIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);


const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            const result = (reader.result as string).split(',')[1];
            resolve(result);
        };
        reader.onerror = (error) => reject(error);
    });
};

const App: React.FC = () => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [isSpeechRecognitionSupported, setIsSpeechRecognitionSupported] = useState(false);
    const [image, setImage] = useState<{ file: File; previewUrl: string } | null>(null);
    const [isTtsEnabled, setIsTtsEnabled] = useState(false);
    const [isHistoryVisible, setIsHistoryVisible] = useState(false);
    const [historyList, setHistoryList] = useState<HistoryListItem[]>([]);
    const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
    
    const isTtsSupported = 'speechSynthesis' in window;

    const chatSession = useRef<Chat | null>(null);
    const speechRecognition = useRef<SpeechRecognition | null>(null);
    const chatContainerRef = useRef<HTMLDivElement>(null);
    const isRecordingForSendRef = useRef(false);

    // Setup speech recognition on mount & cleanup TTS on unmount
    useEffect(() => {
        chatSession.current = createChatSession();
        setMessages([
            {
                id: `thumba-intro-${Date.now()}`,
                sender: Sender.Model,
                text: "Hello! I'm Thumba, your friendly AI assistant. How can I help you today?",
            },
        ]);
        setHistoryList(historyService.getHistoryList());

        const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognitionAPI) {
            setIsSpeechRecognitionSupported(true);
            const recognition: SpeechRecognition = new SpeechRecognitionAPI();
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.lang = 'en-US';

            recognition.onstart = () => setIsListening(true);
            
            recognition.onresult = (event: SpeechRecognitionEvent) => {
                const transcript = Array.from(event.results)
                    .map(result => result[0])
                    .map(result => result.transcript)
                    .join('');
                setInput(transcript);
            };

            speechRecognition.current = recognition;
        }
        
        return () => {
            if (isTtsSupported) {
                window.speechSynthesis.cancel();
            }
        };

    }, [isTtsSupported]);

    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [messages]);
    
    // Cleanup object URL
    useEffect(() => {
        return () => {
            if (image) {
                URL.revokeObjectURL(image.previewUrl);
            }
        };
    }, [image]);

    const handleRemoveImage = useCallback(() => {
        if (image) {
            URL.revokeObjectURL(image.previewUrl);
            setImage(null);
        }
    }, [image]);

    const handleSend = useCallback(async () => {
        if (isListening) {
            speechRecognition.current?.stop();
        }

        if (isTtsSupported) {
            window.speechSynthesis.cancel();
        }

        if ((!input.trim() && !image) || isLoading || !chatSession.current) return;

        let conversationId = currentConversationId;
        if (!conversationId) {
            conversationId = Date.now().toString();
            setCurrentConversationId(conversationId);
        }

        const userMessage: Message = {
            id: `user-${Date.now()}`,
            sender: Sender.User,
            text: input.trim(),
            imageUrl: image?.previewUrl,
        };

        setMessages(prev => [...prev, userMessage, { id: `model-placeholder-${Date.now()}`, sender: Sender.Model, text: '' }]);
        setInput('');
        setIsLoading(true);

        try {
            const messageParts: Part[] = [{ text: userMessage.text }];

            if (image) {
                const base64Image = await fileToBase64(image.file);
                messageParts.push({
                    inlineData: {
                        mimeType: image.file.type,
                        data: base64Image,
                    },
                });
            }

            const stream = await chatSession.current.sendMessageStream({ message: messageParts });
            
            let responseText = '';
            for await (const chunk of stream) {
                responseText += chunk.text;
                setMessages(prev => {
                    const newMessages = [...prev];
                    const lastMessage = newMessages[newMessages.length - 1];
                    if (lastMessage.sender === Sender.Model) {
                        lastMessage.text = responseText;
                    }
                    return newMessages;
                });
            }

            setMessages(prev => {
                const finalMessages = [...prev];
                finalMessages[finalMessages.length - 1].id = `model-${Date.now()}`;
                historyService.saveConversation(conversationId!, finalMessages);
                setHistoryList(historyService.getHistoryList());
                return finalMessages;
            });

            if (isTtsEnabled && responseText) {
                const utterance = new SpeechSynthesisUtterance(responseText);
                window.speechSynthesis.speak(utterance);
            }

        } catch (error) {
            console.error("Error sending message:", error);
            
            let errorMessage = "Sorry, I encountered an error. Please check your API key and network connection, then try again.";

            if (error instanceof Error && error.message) {
                 errorMessage = `Sorry, an error occurred:\n\n${error.message}\n\nPlease double-check your API key and network connection.`;
            }

            setMessages(prev => {
                const newMessages = [...prev];
                const lastMessage = newMessages[newMessages.length - 1];
                if (lastMessage.sender === Sender.Model && lastMessage.text === '') {
                     lastMessage.text = errorMessage;
                } else {
                    newMessages.push({
                        id: `error-${Date.now()}`,
                        sender: Sender.Model,
                        text: errorMessage
                    });
                }
                return newMessages;
            });
        } finally {
            setIsLoading(false);
            if (image) {
                handleRemoveImage();
            }
        }
    }, [isListening, input, image, isLoading, handleRemoveImage, isTtsEnabled, isTtsSupported, currentConversationId]);


    // Effect to update speech recognition handlers that depend on state
    useEffect(() => {
        if (speechRecognition.current) {
            speechRecognition.current.onend = () => {
                setIsListening(false);
                if (isRecordingForSendRef.current) {
                    isRecordingForSendRef.current = false;
                    handleSend();
                }
            };
            speechRecognition.current.onerror = (event: SpeechRecognitionErrorEvent) => {
                console.error("Speech recognition error:", event.error);
                setIsListening(false);
                setIsRecording(false);
                isRecordingForSendRef.current = false;
            };
        }
    }, [handleSend]);


    const handleListen = () => {
        if (!speechRecognition.current) return;

        if (isListening) {
            speechRecognition.current.stop();
        } else {
            setInput('');
            speechRecognition.current.start();
        }
    };
    
    const handleStartRecordingMessage = () => {
        if (!speechRecognition.current) return;
        if (isListening) {
            speechRecognition.current.stop();
        }
        isRecordingForSendRef.current = true;
        setInput('');
        speechRecognition.current.start();
        setIsRecording(true);
    };

    const handleStopRecordingMessage = () => {
        if (!speechRecognition.current) return;
        // onend will handle sending the message
        speechRecognition.current.stop();
        setIsRecording(false);
    };


    const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
             // Revoke previous URL if one exists
            if (image) {
                URL.revokeObjectURL(image.previewUrl);
            }
            const previewUrl = URL.createObjectURL(file);
            setImage({ file, previewUrl });
        }
    };
    
    const toggleTts = () => {
        setIsTtsEnabled(prev => !prev);
        if (isTtsEnabled) {
            window.speechSynthesis.cancel();
        }
    };

    const handleNewChat = () => {
        if (isListening) {
            speechRecognition.current?.stop();
        }
        if (isTtsSupported) {
            window.speechSynthesis.cancel();
        }
        
        setCurrentConversationId(null);
        setMessages([
            {
                id: `thumba-intro-${Date.now()}`,
                sender: Sender.Model,
                text: "Hello! I'm Thumba, your friendly AI assistant. How can I help you today?",
            },
        ]);
        setInput('');
        setIsLoading(false);
        handleRemoveImage();
        setIsHistoryVisible(false);

        chatSession.current = createChatSession();
    };

    const loadConversation = (id: string) => {
        const conversationMessages = historyService.getConversation(id);
        if (conversationMessages) {
            setMessages(conversationMessages);
            setCurrentConversationId(id);
            setIsHistoryVisible(false);
            setInput('');
            setIsLoading(false);
            handleRemoveImage();
            if (isTtsSupported) {
                window.speechSynthesis.cancel();
            }
            chatSession.current = createChatSession();
        }
    };

    const handleDeleteConversation = (id: string) => {
        const updatedList = historyService.deleteConversation(id);
        setHistoryList(updatedList);
        if (currentConversationId === id) {
            handleNewChat();
        }
    };

    const handleClearAllHistory = () => {
        historyService.clearAllHistory();
        setHistoryList([]);
        if (currentConversationId) {
            handleNewChat();
        }
        setIsHistoryVisible(false);
    };


    return (
        <div className="flex flex-col h-screen bg-gray-900 text-white font-sans relative overflow-hidden">
             <ChatHistory 
                isVisible={isHistoryVisible}
                history={historyList}
                activeConversationId={currentConversationId}
                onLoadConversation={loadConversation}
                onDeleteConversation={handleDeleteConversation}
                onNewChat={handleNewChat}
                onClearHistory={handleClearAllHistory}
            />
            {isHistoryVisible && (
                <div 
                    className="absolute inset-0 bg-black/50 z-10" 
                    onClick={() => setIsHistoryVisible(false)}
                    aria-label="Close history panel"
                ></div>
            )}
             <div className={`flex flex-col h-full w-full transform transition-transform duration-300 ease-in-out ${isHistoryVisible ? 'translate-x-64' : 'translate-x-0'}`}>
                <header className="p-4 bg-gray-800 border-b border-gray-700 shadow-lg flex items-center justify-between sticky top-0 z-10">
                    <div className="flex items-center space-x-2">
                         <button
                            onClick={() => setIsHistoryVisible(true)}
                            className="p-2 rounded-full hover:bg-gray-700 transition-colors text-white"
                            aria-label="Show chat history"
                        >
                            <HistoryIcon />
                        </button>
                        <div className="flex items-center">
                            <h1 className="text-xl font-bold text-teal-400">Thumba</h1>
                        </div>
                    </div>
                    <div className="flex items-center space-x-2">
                        <button
                            onClick={handleNewChat}
                            className="p-2 rounded-full hover:bg-gray-700 transition-colors text-white"
                            aria-label="Start new chat"
                        >
                            <NewChatIcon />
                        </button>
                        {isTtsSupported && (
                             <button
                                onClick={toggleTts}
                                className="p-2 rounded-full hover:bg-gray-700 transition-colors text-white"
                                aria-label={isTtsEnabled ? "Disable text-to-speech" : "Enable text-to-speech"}
                             >
                                {isTtsEnabled ? <SpeakerLoudIcon /> : <SpeakerMuteIcon />}
                            </button>
                        )}
                    </div>
                </header>
                <main ref={chatContainerRef} className="flex-1 overflow-y-auto p-4">
                     {messages.map((msg) => (
                        <ChatMessage key={msg.id} message={msg} />
                    ))}
                    {isLoading && messages[messages.length-1].sender === Sender.Model && messages[messages.length-1].text === '' && (
                         <div className="flex items-start gap-3 my-4 justify-start">
                             <div className="w-8 h-8 rounded-full bg-teal-500 flex items-center justify-center flex-shrink-0">
                                 <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" viewBox="0 0 20 20" fill="currentColor">
                                    <path d="M10 2a1.5 1.5 0 110 3 1.5 1.5 0 010-3zM10 8.5a1.5 1.5 0 110 3 1.5 1.5 0 010-3zM10 15a1.5 1.5 0 110 3 1.5 1.5 0 010-3z" />
                                </svg>
                            </div>
                            <div className="max-w-md md:max-w-2xl px-4 py-3 rounded-xl shadow-md bg-gray-700 flex items-center">
                                <div className="w-2 h-2 bg-white rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                                <div className="w-2 h-2 bg-white rounded-full animate-bounce [animation-delay:-0.15s] mx-1.5"></div>
                                <div className="w-2 h-2 bg-white rounded-full animate-bounce"></div>
                            </div>
                        </div>
                    )}
                </main>
                <ChatInput
                    input={input}
                    setInput={setInput}
                    onSend={handleSend}
                    isLoading={isLoading}
                    isListening={isListening}
                    onListen={handleListen}
                    showMicButton={isSpeechRecognitionSupported}
                    onImageSelect={handleImageSelect}
                    imagePreviewUrl={image?.previewUrl ?? null}
                    onRemoveImage={handleRemoveImage}
                    isRecording={isRecording}
                    onStartRecordingMessage={handleStartRecordingMessage}
                    onStopRecordingMessage={handleStopRecordingMessage}
                />
            </div>
        </div>
    );
};

export default App;