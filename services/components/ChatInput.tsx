import React, { useRef, useEffect } from 'react';

interface ChatInputProps {
  input: string;
  setInput: (value: string) => void;
  onSend: () => void;
  isLoading: boolean;
  isListening: boolean;
  onListen: () => void;
  showMicButton: boolean;
  onImageSelect: (event: React.ChangeEvent<HTMLInputElement>) => void;
  imagePreviewUrl: string | null;
  onRemoveImage: () => void;
  isRecording: boolean;
  onStartRecordingMessage: () => void;
  onStopRecordingMessage: () => void;
}

const MicIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" viewBox="0 0 20 20" fill="currentColor">
        <path d="M7 4a3 3 0 016 0v6a3 3 0 11-6 0V4z" />
        <path fillRule="evenodd" d="M5.5 8a4.5 4.5 0 004.5 4.5 4.5 4.5 0 004.5-4.5V4A4.5 4.5 0 105.5 4v4zm-2 0a6.5 6.5 0 1113 0v4a6.5 6.5 0 11-13 0V8z" clipRule="evenodd" />
    </svg>
);

const AudioMessageIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" viewBox="0 0 20 20" fill="currentColor">
        <path d="M7 4a3 3 0 016 0v6a3 3 0 11-6 0V4z" />
        <path fillRule="evenodd" d="M3.5 9a.5.5 0 01.5.5v1a.5.5 0 01-1 0v-1a.5.5 0 01.5-.5zM5.5 9a.5.5 0 01.5.5v3a.5.5 0 01-1 0v-3a.5.5 0 01.5-.5zM7.5 9a.5.5 0 01.5.5v5a.5.5 0 01-1 0v-5a.5.5 0 01.5-.5zM9.5 9a.5.5 0 01.5.5v7a.5.5 0 01-1 0v-7a.5.5 0 01.5-.5zM11.5 9a.5.5 0 01.5.5v5a.5.5 0 01-1 0v-5a.5.5 0 01.5-.5zM13.5 9a.5.5 0 01.5.5v3a.5.5 0 01-1 0v-3a.5.5 0 01.5-.5zM15.5 9a.5.5 0 01.5.5v1a.5.5 0 01-1 0v-1a.5.5 0 01.5-.5z" clipRule="evenodd" />
    </svg>
);

const StopIcon: React.FC = () => (
     <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M5 5a1 1 0 00-1 1v8a1 1 0 001 1h8a1 1 0 001-1V6a1 1 0 00-1-1H5z" clipRule="evenodd" />
    </svg>
);

const AttachmentIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M8 4a3 3 0 00-3 3v4a5 5 0 0010 0V7a3 3 0 10-6 0v4a1 1 0 102 0V7a1 1 0 112 0v4a3 3 0 11-6 0V7a5 5 0 0110 0v4a5 5 0 01-10 0V7a3 3 0 00-3-3z" clipRule="evenodd" />
    </svg>
);


const ChatInput: React.FC<ChatInputProps> = ({ 
    input, setInput, onSend, isLoading, 
    isListening, onListen, showMicButton,
    onImageSelect, imagePreviewUrl, onRemoveImage,
    isRecording, onStartRecordingMessage, onStopRecordingMessage
}) => {
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            const scrollHeight = textareaRef.current.scrollHeight;
            const newHeight = Math.min(scrollHeight, 200);
            textareaRef.current.style.height = `${newHeight}px`;
        }
    }, [input]);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (!isLoading) {
                onSend();
            }
        }
    };

    const handleAttachmentClick = () => {
        fileInputRef.current?.click();
    };

    return (
        <div className="p-4 bg-gray-800/80 backdrop-blur-sm border-t border-gray-700 sticky bottom-0">
            <div className="max-w-4xl mx-auto">
                 {imagePreviewUrl && (
                    <div className="relative inline-block mb-2">
                        <img src={imagePreviewUrl} alt="Image preview" className="h-20 w-20 object-cover rounded-lg" />
                        <button 
                            onClick={onRemoveImage}
                            className="absolute top-0 right-0 -mt-2 -mr-2 bg-gray-800 rounded-full p-0.5 text-white"
                            aria-label="Remove image"
                        >
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                            </svg>
                        </button>
                    </div>
                )}
                <div className="relative">
                    <textarea
                        ref={textareaRef}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder={isListening ? "Listening..." : "Ask Thumba anything..."}
                        rows={1}
                        className="w-full bg-gray-700 text-white rounded-lg p-3 pr-52 resize-none focus:outline-none focus:ring-2 focus:ring-teal-500 transition-shadow disabled:opacity-70"
                        disabled={isLoading}
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center space-x-2">
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={onImageSelect}
                            accept="image/*"
                            className="hidden"
                        />
                        <button
                            onClick={handleAttachmentClick}
                            disabled={isLoading}
                            className="p-2 rounded-full bg-gray-600 hover:bg-gray-500 disabled:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            aria-label="Attach image"
                        >
                            <AttachmentIcon />
                        </button>
                        {showMicButton && (
                          <>
                            <button
                                onClick={onListen}
                                disabled={isLoading}
                                className={`p-2 rounded-full transition-colors ${
                                    isListening && !isRecording ? 'bg-red-500 hover:bg-red-600' : 'bg-gray-600 hover:bg-gray-500'
                                } disabled:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed`}
                                aria-label={isListening ? "Stop listening" : "Start listening"}
                            >
                                {isListening && !isRecording ? <StopIcon /> : <MicIcon />}
                            </button>
                            <button
                                onMouseDown={onStartRecordingMessage}
                                onMouseUp={onStopRecordingMessage}
                                onTouchStart={onStartRecordingMessage}
                                onTouchEnd={onStopRecordingMessage}
                                disabled={isLoading}
                                className={`p-2 rounded-full transition-colors ${
                                    isRecording ? 'bg-red-500 hover:bg-red-600' : 'bg-gray-600 hover:bg-gray-500'
                                } disabled:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed`}
                                aria-label={isRecording ? "Stop recording and send" : "Record audio message"}
                            >
                               <AudioMessageIcon />
                            </button>
                          </>
                        )}
                        <button
                            onClick={onSend}
                            disabled={isLoading || (!input.trim() && !imagePreviewUrl)}
                            className="p-2 rounded-full bg-teal-500 hover:bg-teal-600 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors"
                            aria-label="Send message"
                        >
                            {isLoading ? (
                                <div className="w-5 h-5 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
                            ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" viewBox="0 0 20 20" fill="currentColor">
                                    <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                                </svg>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ChatInput;