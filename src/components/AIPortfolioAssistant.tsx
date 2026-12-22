import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, Send, RotateCcw, ChevronDown } from 'lucide-react';
import { PERSONAL_INFO } from '../data/portfolioData.ts';
import { apiUrl } from '../utils/api.ts';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  source?: 'gemini' | 'fallback' | 'offline';
}

const INITIAL_MESSAGE: ChatMessage = {
  id: 'welcome-msg',
  sender: 'assistant',
  text: `Hi — ask me anything about Sudarshan's studies (SEE 3.62 GPA, Grade 12 2.94 GPA, BIT Semester 1), GameHub Arcade, skills, or how to reach him.`,
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
};

const SUGGESTED_QUESTIONS = [
  { label: 'Education', prompt: 'Tell me about Sudarshan’s education background and GPA.' },
  { label: 'GameHub Arcade', prompt: 'Tell me about the GameHub Arcade project.' },
  { label: 'Skills', prompt: 'What technical skills does Sudarshan have?' },
  { label: 'Contact', prompt: 'How can I contact Sudarshan?' },
];

export const AIPortfolioAssistant: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      setHasUnread(false);
    }
  }, [messages, isOpen]);

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || inputText).trim();
    if (!query || isLoading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    try {
      const response = await fetch(apiUrl('/api/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: query }),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        const msg =
          response.status === 429
            ? data?.error || 'Too many questions right now. Please wait a moment and try again.'
            : data?.error || 'The assistant is temporarily unavailable.';
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            sender: 'assistant',
            text: msg,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            source: 'offline',
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          sender: 'assistant',
          text: data?.reply || 'I could not load a response right now. You can reach Sudarshan directly on WhatsApp at +977 9744690125.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          source: data?.source === 'gemini' ? 'gemini' : 'fallback',
        },
      ]);
      if (!isOpen) setHasUnread(true);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `offline-${Date.now()}`,
          sender: 'assistant',
          text: 'The backend assistant is currently offline. Quick summary: Sudarshan Lama is studying BIT Semester 1 in Kathmandu (SEE: 3.62 GPA, Grade 12: 2.94 GPA). Reach him on WhatsApp at +977 9744690125 or via sudarshanlama09@gmail.com.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          source: 'offline',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end">
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="relative inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#172554] hover:bg-[#1E2E5C] text-[#F5F5F0] border border-[#F5F5F0]/15 hover:border-[#8B5CF6]/60 text-xs font-medium shadow-lg transition-colors cursor-pointer"
          aria-label="Open portfolio assistant"
        >
          <MessageSquare className="w-4 h-4 text-[#A78BFA]" />
          <span>Ask a question</span>
          {hasUnread && (
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-[#8B5CF6] rounded-full" />
          )}
        </button>
      )}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="w-[92vw] sm:w-[380px] h-[500px] max-h-[82vh] rounded-2xl bg-[#121D36] border border-[#F5F5F0]/12 shadow-2xl flex flex-col overflow-hidden text-[#F5F5F0]"
          >
            <div className="p-4 bg-[#0B1221] border-b border-[#F5F5F0]/[0.08] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <img
                  src={PERSONAL_INFO.profileImage}
                  alt="Sudarshan Lama"
                  className="w-8 h-8 rounded-full object-cover border border-[#F5F5F0]/15"
                />
                <div>
                  <h3 className="text-sm font-medium text-[#F5F5F0] leading-tight">
                    Portfolio Assistant
                  </h3>
                  <span className="text-[11px] text-[#9AA6BD]">
                    About Sudarshan
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setMessages([INITIAL_MESSAGE])}
                  title="Reset chat"
                  aria-label="Reset chat"
                  className="p-1.5 rounded-lg text-[#9AA6BD] hover:text-[#F5F5F0] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  title="Close"
                  aria-label="Close assistant"
                  className="p-1.5 rounded-lg text-[#9AA6BD] hover:text-[#F5F5F0] transition-colors cursor-pointer"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 text-sm">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-3.5 py-2.5 leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-[#8B5CF6] text-[#F5F5F0]'
                        : 'bg-[#0B1221] text-[#C5CCDC] border border-[#F5F5F0]/[0.06]'
                    }`}
                  >
                    <p className="whitespace-pre-wrap text-xs sm:text-[13px]">{msg.text}</p>
                    <div className="flex items-center justify-between gap-3 mt-1 text-[10px] opacity-65 font-mono">
                      <span>
                        {msg.source === 'fallback'
                          ? 'Quick summary'
                          : msg.source === 'offline'
                            ? 'Offline fallback'
                            : ''}
                      </span>
                      <span>{msg.timestamp}</span>
                    </div>
                  </div>
                </div>
              ))}

              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-[#0B1221] border border-[#F5F5F0]/[0.08] rounded-xl px-3.5 py-2 text-xs text-[#9AA6BD]">
                    Thinking…
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            <div className="px-3 py-2 bg-[#0B1221]/80 border-t border-[#F5F5F0]/[0.08] flex gap-1.5 overflow-x-auto shrink-0">
              {SUGGESTED_QUESTIONS.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(item.prompt)}
                  disabled={isLoading}
                  className="px-2.5 py-1 rounded-md bg-[#121D36] hover:bg-[#172554] text-[#CDD4E2] hover:text-[#F5F5F0] border border-[#F5F5F0]/[0.1] text-[11px] whitespace-nowrap transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="p-3 bg-[#0B1221] border-t border-[#F5F5F0]/[0.1] flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Ask a question..."
                maxLength={1000}
                disabled={isLoading}
                className="flex-1 bg-[#121D36] border border-[#F5F5F0]/15 focus:border-[#8B5CF6] focus:outline-none rounded-lg px-3 py-2 text-xs text-[#F5F5F0] placeholder-[#94A3B8]"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || isLoading}
                className="p-2 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-40 text-[#F5F5F0] transition-colors cursor-pointer shrink-0"
                aria-label="Send message"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
