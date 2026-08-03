'use client';

import { useApp } from '@/app/contexts/AppContext';
import { useState } from 'react';

export default function SolveTool() {
  const { loading, setLoading, setError, userContext } = useApp();
  const [topic, setTopic] = useState('');
  const [result, setResult] = useState<any>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      setError('Descreva o problema ou tema a resolver');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/solve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          context: userContext.filled ? userContext : null,
        }),
      });

      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Erro na análise');

      setResult(data);
      setTopic('');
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
          <h2>Análise: {topic}</h2>

          <div className="section">
            <h3>Diagnóstico</h3>
            <p>{result.diagnosis}</p>
          </div>

          {result.solutions && (
            <div className="section">
              <h3>Soluções Propostas</h3>
              {result.solutions.map((sol: any, i: number) => (
                <div key={i} style={{ marginBottom: '16px', padding: '12px', background: '#f5f5f5', borderRadius: '4px' }}>
                  <h4 style={{ margin: '0 0 8px' }}>Opção {i + 1}: {sol.option}</h4>
                  <p style={{ fontSize: '13px', margin: '4px 0' }}>
                    <strong>Trade-offs:</strong> {sol.tradeoffs}
                  </p>
                  <p style={{ fontSize: '13px', margin: '4px 0' }}>
                    <strong>Timeline:</strong> {sol.timeline}
                  </p>
                </div>
              ))}
            </div>
          )}

          {result.implementation && (
            <div className="section">
              <h3>Passos de Implementação</h3>
              <ol>
                {result.implementation.map((step: string, i: number) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>
          )}

          {result.risks && (
            <div className="section">
              <h3>Riscos Identificados</h3>
              <ul>
                {result.risks.map((risk: string, i: number) => (
                  <li key={i}>{risk}</li>
                ))}
              </ul>
            </div>
          )}

          {result.success_metrics && (
            <div className="section">
              <h3>Métricas de Sucesso</h3>
              <ul>
                {result.success_metrics.map((metric: string, i: number) => (
                  <li key={i}>{metric}</li>
                ))}
              </ul>
            </div>
          )}

          {result.tips && (
            <div className="section">
              <h3>Dicas Estratégicas</h3>
              <ul>
                {result.tips.map((tip: string, i: number) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>
          )}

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
          <label>Qual é o seu desafio ou problema?</label>
          <textarea
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Descreva o problema: Ex: Precisamos expandir para um novo mercado, mas temos dúvidas sobre viabilidade. Temos restrições de capital e equipe pequena..."
            rows={4}
            disabled={loading}
          />
        </div>

        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Analisando...' : 'Obter Direcionamento Estratégico'}
        </button>
      </form>

      <div className="section" style={{ marginTop: '24px' }}>
        <h3>Como funciona?</h3>
        <p>
          O Solve analisa seu desafio estratégico e oferece:
        </p>
        <ul>
          <li><strong>Diagnóstico:</strong> Separação entre sintomas e raízes do problema</li>
          <li><strong>Opções:</strong> Caminhos viáveis com trade-offs e prazos</li>
          <li><strong>Implementação:</strong> Passos práticos executáveis</li>
          <li><strong>Riscos:</strong> Obstáculos e como mitigá-los</li>
          <li><strong>Métricas:</strong> Como medir sucesso da solução</li>
        </ul>
      </div>
    </div>
  );
}
