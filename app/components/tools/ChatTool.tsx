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
          <div style={{ textAlign: 'center', color: '#999', marginTop: '40px' }}>
            <p>Inicie uma conversa com o assistente Brentor.ai</p>
            <p style={{ fontSize: '12px' }}>Você pode pedir análises, comparações, sínteses ou conselhos estratégicos.</p>
          </div>
        ) : (
          chatHistory.map((msg, i) => (
            <div key={i} style={{
              marginBottom: '16px',
              padding: '12px',
              borderRadius: '4px',
              background: msg.role === 'user' ? '#e8f4f8' : '#f0f0f0',
              textAlign: msg.role === 'user' ? 'right' : 'left'
            }}>
              <p style={{ margin: '0 0 4px', fontWeight: 'bold', fontSize: '11px', color: '#666' }}>
                {msg.role === 'user' ? 'Você' : 'Brentor.ai'}
              </p>
              <p style={{ margin: 0, fontSize: '14px' }}>{msg.content}</p>
            </div>
          ))
        )}
        {loading && (
          <div style={{ textAlign: 'center', color: '#999' }}>
            <p>Processando...</p>
          </div>
        )}
        <div ref={messagesEnd} />
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '8px' }}>
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Digite sua pergunta ou solicitação..."
          disabled={loading}
          style={{ flex: 1, padding: '10px', borderRadius: '4px', border: '1px solid #ddd' }}
        />
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? '...' : '→'}
        </button>
      </form>
    </div>
  );
}
