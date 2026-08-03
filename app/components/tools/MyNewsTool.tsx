'use client';

import { useApp } from '@/app/contexts/AppContext';
import { useState } from 'react';

export default function MyNewsTool() {
  const { loading, setLoading, setError, userContext } = useApp();
  const [topics, setTopics] = useState(['tecnologia', 'economia']);
  const [scope, setScope] = useState<'br' | 'intl' | 'both'>('br');
  const [result, setResult] = useState<any>(null);

  const addTopic = () => {
    setTopics([...topics, '']);
  };

  const updateTopic = (index: number, value: string) => {
    const updated = [...topics];
    updated[index] = value;
    setTopics(updated);
  };

  const removeTopic = (index: number) => {
    if (topics.length > 1) {
      setTopics(topics.filter((_, i) => i !== index));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const filled = topics.filter((t) => t.trim());
    if (filled.length === 0) {
      setError('Informe ao menos um tópico');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/mynews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topics: filled,
          scope,
          version: '2.0',
          context: userContext.filled ? userContext : null,
          userName: 'Usuário',
        }),
      });

      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Erro ao buscar notícias');

      setResult(data.result);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  if (result) {
    return (
      <div className="content">
        <div className="results-panel">
          <h2>Seu Jornal Personalizado</h2>
          <p style={{ color: '#666', marginBottom: '20px' }}>
            {result.length} artigos selecionados para você
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
            {result.map((article: any, i: number) => (
              <div key={i} className="sol-card" style={{ cursor: 'pointer', overflow: 'hidden' }}>
                {article.image && (
                  <img src={article.image} alt="" style={{ width: '100%', height: '180px', objectFit: 'cover', marginBottom: '12px' }} />
                )}
                <h4 style={{ margin: '0 0 8px' }}>{article.title}</h4>
                <p style={{ fontSize: '12px', color: '#999', margin: '0 0 8px' }}>
                  {article.source} · {article.published}
                </p>
                <p style={{ fontSize: '13px', color: '#555', margin: '0 0 12px' }}>
                  {article.content?.substring(0, 100)}...
                </p>
                {article.topic && (
                  <span style={{ display: 'inline-block', padding: '2px 8px', background: '#e8f4f8', borderRadius: '3px', fontSize: '11px', color: '#0066cc' }}>
                    {article.topic}
                  </span>
                )}
              </div>
            ))}
          </div>

          <button onClick={() => setResult(null)} style={{ marginTop: '20px' }}>
            ← Voltar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="content">
      <form onSubmit={handleSubmit} className="form-card">
        <div className="form-group">
          <label>Tópicos de Interesse</label>
          {topics.map((topic, index) => (
            <div key={index} style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
              <input
                type="text"
                value={topic}
                onChange={(e) => updateTopic(index, e.target.value)}
                placeholder={`Tópico ${index + 1}`}
                disabled={loading}
                style={{ flex: 1 }}
              />
              {topics.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeTopic(index)}
                  disabled={loading}
                  style={{ padding: '6px 12px' }}
                >
                  ✕
                </button>
              )}
            </div>
          ))}
          <button type="button" onClick={addTopic} disabled={loading} style={{ marginTop: '8px' }}>
            + Adicionar Tópico
          </button>
        </div>

        <div className="form-group">
          <label>Escopo Geográfico</label>
          <div style={{ display: 'flex', gap: '12px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <input
                type="radio"
                name="scope"
                value="br"
                checked={scope === 'br'}
                onChange={(e) => setScope(e.target.value as any)}
                disabled={loading}
              />
              Brasil
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <input
                type="radio"
                name="scope"
                value="intl"
                checked={scope === 'intl'}
                onChange={(e) => setScope(e.target.value as any)}
                disabled={loading}
              />
              Internacional
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <input
                type="radio"
                name="scope"
                value="both"
                checked={scope === 'both'}
                onChange={(e) => setScope(e.target.value as any)}
                disabled={loading}
              />
              Ambos
            </label>
          </div>
        </div>

        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Buscando notícias...' : 'Gerar Jornal'}
        </button>
      </form>
    </div>
  );
}
