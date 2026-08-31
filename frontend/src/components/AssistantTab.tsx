import React, { useState } from 'react';
import { assistantApi, ApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Bot, Send, User, Sparkles, Loader2, Lock } from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  intent?: string;
  timestamp: string;
}

export const AssistantTab: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [inputMessage, setInputMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: 'Hello! I am your Carbon Tracker AI assistant. I can answer questions about your monthly emissions, carbon score, receipt count, top emission category, or tips to lower your carbon footprint.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const quickQuestions = [
    'What is my carbon footprint this month?',
    'What is my carbon score?',
    'Which category produces the most emissions?',
    'How many receipts did I upload?',
    'How can I reduce my carbon footprint?',
  ];

  const handleSend = async (messageToSend?: string) => {
    const text = (messageToSend || inputMessage).trim();
    if (!text || sending) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!messageToSend) setInputMessage('');
    setSending(true);

    try {
      const res = await assistantApi.chat(text);
      const assistantText = res.data?.message || res.message || 'Response generated.';

      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'assistant',
        text: assistantText,
        intent: res.data?.intent,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      const errorText =
        err instanceof ApiError ? err.message : 'Sorry, I encountered an error. Please try again.';

      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'assistant',
        text: errorText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setSending(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="p-12 text-center rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/20 max-w-lg mx-auto space-y-4 my-8">
        <div className="w-12 h-12 rounded-2xl bg-[#4CD9E0]/15 text-[#4CD9E0] border border-[#4CD9E0]/30 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold font-[#Space_Grotesk] text-[#E9F1F7]">Sign In Required</h2>
        <p className="text-xs text-[#8FA6BC]">
          The AI Assistant requires access to your personal carbon metrics. Please sign in to ask questions about your footprint.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      {/* Title */}
      <div className="p-6 rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/20">
        <span className="text-xs font-mono uppercase text-[#4CD9E0] tracking-wider flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          Deterministic Natural Language Carbon Assistant
        </span>
        <h1 className="text-2xl font-bold font-[#Space_Grotesk] text-[#E9F1F7] mt-1">
          AI Assistant Chatbot
        </h1>
        <p className="text-xs text-[#8FA6BC] mt-0.5">
          Ask questions about your carbon footprint, score, emissions breakdown, and reduction strategies.
        </p>
      </div>

      {/* Suggested Quick Question Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {quickQuestions.map((q, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(q)}
            disabled={sending}
            className="px-3 py-1.5 rounded-lg bg-[#0F1D2E] hover:bg-[#122238] border border-[#8FA6BC]/20 text-xs text-[#E9F1F7] whitespace-nowrap transition-colors shrink-0 disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Messages Container */}
      <div className="p-6 rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/20 min-h-[380px] max-h-[500px] overflow-y-auto space-y-4 flex flex-col">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-3 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold ${
                msg.sender === 'user'
                  ? 'bg-[#FF9F1C]/20 text-[#FF9F1C] border border-[#FF9F1C]/30'
                  : 'bg-[#4CD9E0]/20 text-[#4CD9E0] border border-[#4CD9E0]/30'
              }`}
            >
              {msg.sender === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>

            <div className={`max-w-[75%] space-y-1 ${msg.sender === 'user' ? 'text-right' : ''}`}>
              <div
                className={`p-4 rounded-2xl text-xs leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-[#4CD9E0] text-[#0A121C] font-medium rounded-tr-none'
                    : 'bg-[#0D1826] border border-[#8FA6BC]/15 text-[#E9F1F7] rounded-tl-none'
                }`}
              >
                {msg.text}
              </div>
              <div className="text-[10px] text-[#8FA6BC] px-1 font-mono">{msg.timestamp}</div>
            </div>
          </div>
        ))}

        {sending && (
          <div className="flex items-center gap-3 text-xs text-[#8FA6BC] p-2">
            <Loader2 className="w-4 h-4 text-[#4CD9E0] animate-spin" />
            <span>AI Assistant analyzing live carbon database...</span>
          </div>
        )}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex items-center gap-2"
      >
        <input
          type="text"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          placeholder="Ask a question (e.g. 'What is my carbon footprint this month?')..."
          disabled={sending}
          className="flex-1 bg-[#0F1D2E] border border-[#8FA6BC]/20 rounded-xl px-4 py-3 text-xs text-[#E9F1F7] placeholder-[#5C7085] focus:outline-none focus:border-[#4CD9E0]"
        />
        <button
          type="submit"
          disabled={!inputMessage.trim() || sending}
          className="px-5 py-3 rounded-xl bg-[#4CD9E0] hover:bg-[#3ec4cb] disabled:opacity-50 text-[#0A121C] font-semibold text-xs transition-all flex items-center gap-2 shrink-0 shadow-lg shadow-[#4CD9E0]/10"
        >
          <Send className="w-4 h-4" />
          <span>Send</span>
        </button>
      </form>
    </div>
  );
};
