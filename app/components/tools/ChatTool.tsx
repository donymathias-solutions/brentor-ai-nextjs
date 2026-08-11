'use client';

import { useApp } from '@/app/contexts/AppContext';
import { useRef, useEffect } from 'react';

export default function ChatTool() {
  const { loading, setLoading, setError, chatHistory, addChatMessage, userContext } = useApp();
  const [message, setMessage] = require('react').useState('');
  const messagesEnd = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEnd.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || loading) return;

    const userMsg = message;
    setMessage('');
    addChatMessage('user', userMsg);
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg,
          plan: 'free',
          context: userContext.filled ? userContext : null,
          history: chatHistory.slice(-8),
        }),
      });

      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Erro na resposta');

      addChatMessage('assistant', data.reply);
      if (data.tool) {
        // Tool suggestion could be used to auto-navigate or show a prompt
        console.log('Tool suggested:', data.tool);
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="content" style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 1, overflowY: 'auto', marginBottom: '20px', minHeight: '400px' }}>
        {chatHistory.length === 0 ? (
          <div className="empty" style={{ marginTop: '40px' }}>
            <p>Inicie uma conversa com o assistente Brentor.ai</p>
            <p style={{ fontSize: '12px' }}>Você pode pedir análises, comparações, sínteses ou conselhos estratégicos.</p>
          </div>
        ) : (
          chatHistory.map((msg, i) => (
            <div key={i} className={`msg ${msg.role === 'user' ? 'user' : 'bot'}`}>
              <div className="bubble">
                <p style={{ margin: '0 0 4px', fontWeight: 700, fontSize: '11px', opacity: .7 }}>
                  {msg.role === 'user' ? 'Você' : 'Brentor.ai'}
                </p>
                <p style={{ margin: 0 }}>{msg.content}</p>
              </div>
            </div>
          ))
        )}
        {loading && (
          <div className="muted center">
            <p>Processando...</p>
          </div>
        )}
        <div ref={messagesEnd} />
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '8px' }}>
        <input
          className="input"
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Digite sua pergunta ou solicitação..."
          disabled={loading}
          style={{ flex: 1 }}
        />
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? '...' : '→'}
        </button>
      </form>
    </div>
  );
}
