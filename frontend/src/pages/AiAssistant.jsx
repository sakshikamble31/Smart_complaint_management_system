import React, { useState, useEffect, useRef } from 'react';
import { Bot, Send, User, Sparkles, BookOpen, Copy, Check, RefreshCw, Trash2, ArrowRight } from 'lucide-react';
import api from '../services/api';

export default function AiAssistant() {
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      text: 'Hello! I am your RAG Knowledge Assistant. Ask me anything about company SOPs, SLA resolution procedures, or complaint handling guidelines.',
      sources: []
    }
  ]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = async (textToSend) => {
    const promptText = textToSend || query;
    if (!promptText.trim()) return;

    const userMsg = { id: Date.now(), sender: 'user', text: promptText };
    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setQuery('');
    setLoading(true);

    try {
      const res = await api.post('/rag/chat', { query: promptText });
      const botMsg = {
        id: Date.now() + 1,
        sender: 'bot',
        text: res.data.answer,
        sources: res.data.sources || []
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'bot',
          text: 'Apologies, I encountered an issue retrieving information from the vector database. Please try again.',
          sources: []
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (id, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const suggestedPrompts = [
    'How long do we have to resolve billing complaints?',
    'What is the escalation procedure for critical outages?',
    'What is the SLA for technical complaints?',
    'What should an agent do when a refund request exceeds $500?'
  ];

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-7rem)] flex flex-col glass-card rounded-3xl border border-slate-800 overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-slate-800 bg-slate-900/80 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="font-bold text-slate-100 text-sm flex items-center gap-2">
              RAG Knowledge Assistant <Sparkles className="w-4 h-4 text-indigo-400" />
            </h2>
            <p className="text-xs text-slate-400">Grounded AI answers using vector-indexed company SOPs</p>
          </div>
        </div>
        <button
          onClick={() => setMessages([messages[0]])}
          className="p-2 text-slate-400 hover:text-slate-200 rounded-xl hover:bg-slate-800 transition"
          title="Clear Chat"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Chat Stream */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex gap-4 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {m.sender === 'bot' && (
              <div className="w-8 h-8 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0 mt-1">
                <Bot className="w-4 h-4" />
              </div>
            )}

            <div className={`max-w-2xl space-y-3 ${m.sender === 'user' ? 'items-end' : 'items-start'}`}>
              <div
                className={`p-4 rounded-3xl text-xs leading-relaxed ${
                  m.sender === 'user'
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                    : 'bg-slate-900 border border-slate-800 text-slate-200'
                }`}
              >
                <div className="whitespace-pre-line">{m.text}</div>
              </div>

              {/* Source Document Citations */}
              {m.sources && m.sources.length > 0 && (
                <div className="p-3 rounded-2xl bg-slate-900/60 border border-slate-800/80 space-y-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-indigo-400" /> Source Document Citations
                  </span>
                  <div className="space-y-1.5">
                    {m.sources.map((s, idx) => (
                      <div key={idx} className="text-[11px] p-2 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                        <span className="font-semibold text-slate-300 truncate max-w-xs">{s.document_name} ({s.department})</span>
                        <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-indigo-500/10 text-indigo-300 border border-indigo-500/30">
                          {s.relevance_score}% match
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {m.sender === 'bot' && m.id !== 1 && (
                <div className="flex items-center gap-2 text-xs text-slate-500 pl-1">
                  <button
                    onClick={() => handleCopy(m.id, m.text)}
                    className="hover:text-slate-300 flex items-center gap-1 transition"
                  >
                    {copiedId === m.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedId === m.id ? 'Copied' : 'Copy'}
                  </button>
                </div>
              )}
            </div>

            {m.sender === 'user' && (
              <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center text-white shrink-0 mt-1 font-bold text-xs">
                U
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex gap-4 items-center">
            <div className="w-8 h-8 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Bot className="w-4 h-4" />
            </div>
            <div className="p-4 rounded-3xl bg-slate-900 border border-slate-800 text-xs text-indigo-400 flex items-center gap-2 animate-pulse">
              <Sparkles className="w-4 h-4" /> Querying vector index and synthesizing grounded answer...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Prompt Chips */}
      <div className="p-3 border-t border-slate-800/60 bg-slate-900/40 px-6">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {suggestedPrompts.map((p, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(p)}
              className="px-3 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 font-medium whitespace-nowrap transition"
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Input Bar */}
      <div className="p-4 border-t border-slate-800 bg-slate-900/80">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-3"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask a question about complaint procedures or SOPs..."
            className="flex-1 bg-slate-950 border border-slate-800 rounded-2xl py-3 px-4 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition"
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="p-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl shadow-lg shadow-indigo-600/30 transition disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
