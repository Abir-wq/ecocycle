'use client';
import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { FiSend, FiRefreshCw } from 'react-icons/fi';
import { RiRobot2Line } from 'react-icons/ri';
import { api } from '@/lib/api';

const SUGGESTIONS = [
  'Which category do old phone chargers go in?',
  'How is plastic recycled?',
  'How do I request a pickup?',
  'Tips to reduce kitchen waste',
];
const WELCOME = { role: 'assistant', text: "Hi! I'm **EcoBot** 🌱 Ask me about waste categories, recycling, or how to book a pickup." };

export default function ChatPanel({ className = '' }) {
  const [messages, setMessages] = useState([WELCOME]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  async function send(text) {
    const content = (text ?? input).trim();
    if (!content || loading) return;
    if (content.length > 2000) return setError('Message is too long (max 2000 characters).');
    const next = [...messages, { role: 'user', text: content }];
    setMessages(next);
    setInput('');
    setError(null);
    setLoading(true);
    try {
      const history = next.filter((m) => m !== WELCOME);
      const res = await api('/api/ai/chat', { method: 'POST', auth: false, body: { messages: history } });
      setMessages((m) => [...m, { role: 'assistant', text: res.reply }]);
    } catch (e) {
      setError(e.message || 'The assistant is unavailable right now.');
    } finally {
      setLoading(false);
    }
  }

  function retry() {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUser) return;
    setMessages((m) => m.slice(0, m.lastIndexOf(lastUser)));
    send(lastUser.text);
  }

  return (
    <div className={`flex flex-col ${className}`}>
      <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={`flex gap-2 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {m.role === 'assistant' && (
              <span className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                <RiRobot2Line />
              </span>
            )}
            <div
              className={`prose-chat max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                m.role === 'user' ? 'rounded-br-sm bg-primary text-primary-content' : 'rounded-bl-sm bg-base-200 text-base-content'
              }`}
            >
              {m.role === 'assistant' ? <ReactMarkdown>{m.text}</ReactMarkdown> : m.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-sm text-base-content/60">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-primary/10 text-primary"><RiRobot2Line /></span>
            <span className="loading loading-dots loading-sm text-primary" /> EcoBot is thinking…
          </div>
        )}
        {error && (
          <div role="alert" className="alert alert-error alert-soft py-2 text-sm">
            <span>{error}</span>
            <button className="btn btn-xs" onClick={retry}><FiRefreshCw /> Retry</button>
          </div>
        )}
        {messages.length === 1 && (
          <div className="flex flex-wrap gap-2 pt-2">
            {SUGGESTIONS.map((s) => (
              <button key={s} className="btn btn-outline btn-primary btn-xs h-auto rounded-full py-1.5 font-normal normal-case" onClick={() => send(s)}>
                {s}
              </button>
            ))}
          </div>
        )}
        <div ref={endRef} />
      </div>
      <form
        className="flex gap-2 border-t border-base-200 p-3"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <input
          className="input input-bordered flex-1 rounded-full"
          placeholder="Ask about recycling…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={2000}
          aria-label="Message"
          disabled={loading}
        />
        <button className="btn btn-circle btn-primary" disabled={loading || !input.trim()} aria-label="Send">
          <FiSend />
        </button>
      </form>
    </div>
  );
}
