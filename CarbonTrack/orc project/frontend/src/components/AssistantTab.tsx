import React, { useState, useRef, useEffect } from 'react';
import { assistantApi, ApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Bot,
  Send,
  User,
  Sparkles,
  Loader2,
  Lock,
  Copy,
  Check,
  RotateCcw,
  MessageSquare,
  HelpCircle,
  TrendingDown,
  PieChart,
  Cpu,
  CornerDownLeft,
  Database,
  ShieldCheck,
} from 'lucide-react';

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
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: 'Hello! I am your CarbonTrack assistant. I can answer questions about your own receipt data — monthly totals, carbon score, highest-emission items, and recorded categories. Ask about your footprint or how to reduce it.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const quickQuestions = [
    { label: 'This Month', query: 'What is my carbon footprint this month?', icon: TrendingDown, color: 'text-cyan-400' },
    { label: 'Eco Score', query: 'What is my carbon score?', icon: Sparkles, color: 'text-amber-400' },
    { label: 'Top Category', query: 'Which category produces the most emissions?', icon: PieChart, color: 'text-emerald-400' },
    { label: 'Receipt Count', query: 'How many receipts did I upload?', icon: MessageSquare, color: 'text-purple-400' },
    { label: 'Reduction Tips', query: 'How can I reduce my carbon footprint?', icon: HelpCircle, color: 'text-pink-400' },
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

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

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleReset = () => {
    setMessages([
      {
        id: 'welcome',
        sender: 'assistant',
        text: 'Conversation reset. Ask me about your recorded emissions.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  if (!isAuthenticated) {
    return (
      <div className="p-12 text-center rounded-3xl bg-[#0A101D]/90 border border-white/[0.08] backdrop-blur-xl max-w-lg mx-auto space-y-5 my-12 shadow-2xl">
        <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/25 flex items-center justify-center mx-auto shadow-lg shadow-cyan-500/20">
          <Lock className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-white tracking-tight">Authentication Required</h2>
          <p className="text-xs text-slate-400 leading-relaxed max-w-sm mx-auto">
            The CarbonTrack assistant reads your own receipt history to answer questions about your carbon budget and recorded emissions.
          </p>
        </div>
        <div className="pt-2">
          <span className="text-[11px] font-mono text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-3 py-1.5 rounded-full inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            Sign in or use 1-Click Demo Login to activate
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-[#0A101D]/90 border border-white/[0.08] backdrop-blur-xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono uppercase bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-full border border-emerald-500/20 font-semibold tracking-wider flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Rule-based Assistant
            </span>
            <span className="text-[11px] font-mono text-slate-400 bg-white/[0.03] px-2.5 py-1 rounded-full border border-white/[0.06] flex items-center gap-1.5">
              <Database className="w-3 h-3 text-cyan-400" />
              Your Receipt Data
            </span>
          </div>
          <div>
            <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2.5">
              Carbon Assistant
              <span className="text-xs font-mono font-medium text-cyan-400 bg-cyan-500/10 border border-cyan-500/25 px-2 py-0.5 rounded-md">
                Keyword Matching
              </span>
            </h1>
            <p className="text-xs text-slate-400 mt-1 max-w-xl leading-relaxed">
              Answers questions about your recorded receipts, estimated emissions, and reduction tips using keyword matching over your own data.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start md:self-center">
          <button
            onClick={handleReset}
            title="Reset conversation"
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-slate-300 hover:text-white transition-all text-xs font-medium"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Chat</span>
          </button>
        </div>
      </div>

      {/* Suggested Quick Question Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs no-scrollbar">
        <span className="text-[11px] uppercase tracking-wider font-mono text-slate-500 shrink-0 pl-1">
          Quick queries:
        </span>
        {quickQuestions.map((q, idx) => {
          const Icon = q.icon;
          return (
            <button
              key={idx}
              onClick={() => handleSend(q.query)}
              disabled={sending}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0A101D]/80 hover:bg-[#121B2F] border border-white/[0.08] hover:border-cyan-400/40 text-slate-200 hover:text-white whitespace-nowrap transition-all shrink-0 disabled:opacity-40 group shadow-sm"
            >
              <Icon className={`w-3.5 h-3.5 ${q.color} group-hover:scale-110 transition-transform`} />
              <span className="font-medium text-xs">{q.label}</span>
            </button>
          );
        })}
      </div>

      {/* Chat Messages Container */}
      <div className="p-6 sm:p-7 rounded-3xl bg-[#080D18]/95 border border-white/[0.08] min-h-[460px] max-h-[580px] overflow-y-auto space-y-5 flex flex-col shadow-2xl relative">
        <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/[0.02] rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-emerald-500/[0.02] rounded-full blur-3xl pointer-events-none" />

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-3.5 relative z-10 ${
              msg.sender === 'user' ? 'flex-row-reverse' : ''
            }`}
          >
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold shadow-md ring-1 ${
                msg.sender === 'user'
                  ? 'bg-gradient-to-tr from-amber-500 to-amber-400 text-slate-950 ring-amber-400/30'
                  : 'bg-gradient-to-tr from-emerald-400 to-cyan-400 text-slate-950 ring-cyan-400/30'
              }`}
            >
              {msg.sender === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>

            <div className={`max-w-[82%] space-y-1.5 ${msg.sender === 'user' ? 'text-right' : ''}`}>
              <div
                className={`p-4 rounded-2xl text-xs sm:text-sm leading-relaxed relative group transition-all ${
                  msg.sender === 'user'
                    ? 'bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 font-semibold rounded-tr-none shadow-lg shadow-cyan-500/10'
                    : 'bg-[#0E1729]/95 border border-white/[0.08] text-slate-200 rounded-tl-none shadow-md backdrop-blur-md'
                }`}
              >
                <div className="whitespace-pre-wrap">{msg.text}</div>

                {msg.sender === 'assistant' && (
                  <button
                    onClick={() => handleCopy(msg.id, msg.text)}
                    className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-white/[0.04] opacity-0 group-hover:opacity-100 hover:text-cyan-400 text-slate-400 transition-all border border-white/[0.06]"
                    title="Copy response"
                  >
                    {copiedId === msg.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>

              <div
                className={`flex items-center gap-2 px-1 text-[10px] text-slate-500 font-mono ${
                  msg.sender === 'user' ? 'justify-end' : ''
                }`}
              >
                <span>{msg.timestamp}</span>
                {msg.intent && (
                  <span className="bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded-md border border-cyan-500/20 font-medium">
                    intent: {msg.intent}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}

        {sending && (
          <div className="flex items-center gap-3 text-xs text-cyan-400 p-3.5 rounded-2xl bg-cyan-500/10 w-fit animate-pulse border border-cyan-500/20">
            <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
              <span className="font-mono">Calculating emissions metrics from your receipts...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex items-center gap-2.5"
      >
        <div className="relative flex-1">
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder="Type a query (e.g. 'What were my grocery emissions last week?' or 'Compare beef vs tofu footprint')..."
            disabled={sending}
            className="w-full bg-[#0A101D] border border-white/[0.08] rounded-2xl px-5 py-4 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400/80 focus:ring-1 focus:ring-cyan-400/20 transition-all shadow-lg"
          />
          <div className="absolute right-4 top-1/2 -translate-y-1/2 hidden sm:flex items-center gap-1 text-[10px] font-mono text-slate-500 pointer-events-none">
            <CornerDownLeft className="w-3 h-3 text-slate-500" />
            <span>Enter</span>
          </div>
        </div>

        <button
          type="submit"
          disabled={!inputMessage.trim() || sending}
          className="px-6 py-4 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 hover:brightness-110 disabled:opacity-30 text-slate-950 font-bold text-xs sm:text-sm transition-all flex items-center gap-2 shrink-0 shadow-lg shadow-cyan-500/20 active:scale-95 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Submit</span>
        </button>
      </form>
    </div>
  );
};

export default AssistantTab;
