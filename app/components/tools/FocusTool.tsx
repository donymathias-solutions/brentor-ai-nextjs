'use client';

import { useApp } from '@/app/contexts/AppContext';
import { useState } from 'react';

export default function FocusTool() {
  const { loading, setLoading, setError, userContext } = useApp();
  const [content, setContent] = useState('');
  const [objective, setObjective] = useState('');
  const [audience, setAudience] = useState('');
  const [urls, setUrls] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [version, setVersion] = useState('2.0');
  const [result, setResult] = useState<any>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && files.length === 0 && !urls.trim()) {
      setError('Informe conteúdo, arquivo ou URL');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('content', content);
      formData.append('objective', objective);
      formData.append('audience', audience);
      formData.append('version', version);
      if (urls) formData.append('urls', JSON.stringify(urls.split('\n').filter((u) => u.trim())));
      if (userContext.filled) formData.append('context', JSON.stringify(userContext));
      files.forEach((f) => formData.append('files', f));

      const res = await fetch('/api/focus', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Erro na síntese');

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
          <h2>{result.title}</h2>
          <p style={{ color: '#666' }}>Tipo: {result.document_type}</p>

          {result.executive_summary && (
            <div className="section">
              <h3>Resumo Executivo</h3>
              <p>{result.executive_summary}</p>
            </div>
          )}

          {result.key_points && (
            <div className="section">
              <h3>Pontos-Chave</h3>
              <ul>
                {result.key_points.map((p: string, i: number) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>
          )}

          {result.data_points && (
            <div className="section">
              <h3>Dados Relevantes</h3>
              <ul>
                {result.data_points.map((d: any, i: number) => (
                  <li key={i}>
                    <strong>{d.metric}:</strong> {d.value} {d.context && `(${d.context})`}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.alerts && result.alerts.length > 0 && (
            <div className="section">
              <h3>Alertas</h3>
              {result.alerts.map((a: any, i: number) => (
                <div key={i} style={{ padding: '8px', background: a.level === 'Crítico' ? '#fee' : '#ffeaa7', borderRadius: '4px', marginBottom: '8px' }}>
                  <strong>{a.level}:</strong> {a.description}
                </div>
              ))}
            </div>
          )}

          {result.action_items && (
            <div className="section">
              <h3>Ações Recomendadas</h3>
              <ol>
                {result.action_items.map((a: string, i: number) => (
                  <li key={i}>{a}</li>
                ))}
              </ol>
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
          <label>Conteúdo para Analisar</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Cole texto, relatório, e-mail, proposta comercial..."
            rows={4}
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label>Foco da Análise (opcional)</label>
          <input
            type="text"
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
            placeholder="Ex: Riscos legais, oportunidades estratégicas, viabilidade do projeto..."
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label>Audiência</label>
          <select value={audience} onChange={(e) => setAudience(e.target.value)} disabled={loading}>
            <option value="">Geral</option>
            <option value="CEO">CEO / Executivos</option>
            <option value="Departamento Jurídico">Departamento Jurídico</option>
            <option value="Equipe Financeira">Equipe Financeira</option>
            <option value="Equipe Técnica">Equipe Técnica</option>
          </select>
        </div>

        <div className="form-group">
          <label>Versão de Análise</label>
          <select value={version} onChange={(e) => setVersion(e.target.value)} disabled={loading}>
            <option value="2.0">Versão 2.0 (Profunda com implicações estratégicas)</option>
            <option value="1.0">Versão 1.0 (Síntese Objetiva)</option>
          </select>
        </div>

        <div className="form-group">
          <label>URLs para Contexto (uma por linha)</label>
          <textarea
            value={urls}
            onChange={(e) => setUrls(e.target.value)}
            placeholder="https://exemplo.com&#10;https://outro-site.com..."
            rows={2}
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label>Anexar Documentos</label>
          <input
            type="file"
            multiple
            onChange={handleFileChange}
            accept=".pdf,.docx,.txt"
            disabled={loading}
          />
          {files.length > 0 && <small>{files.length} arquivo(s) selecionado(s)</small>}
        </div>

        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Sintetizando...' : 'Gerar Síntese'}
        </button>
      </form>
    </div>
  );
}
