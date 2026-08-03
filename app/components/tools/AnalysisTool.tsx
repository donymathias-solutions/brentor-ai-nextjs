'use client';

import { useApp } from '@/app/contexts/AppContext';
import { useState } from 'react';

export default function AnalysisTool() {
  const { loading, setLoading, setError, userContext, setLastResult } = useApp();
  const [name, setName] = useState('');
  const [info, setInfo] = useState('');
  const [relation, setRelation] = useState('');
  const [deep, setDeep] = useState(false);
  const [links, setLinks] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [result, setResult] = useState<any>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Nome da empresa é obrigatório');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('info', info);
      formData.append('relation', relation);
      formData.append('deep', deep ? 'true' : 'false');
      if (links) formData.append('links', links);
      if (userContext.filled) formData.append('context', JSON.stringify(userContext));
      files.forEach((f) => formData.append('files', f));

      const res = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Erro na análise');

      setResult(data);
      setLastResult({ type: 'analysis', company: { name, ...data } });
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
          <h2>{result.name || name}</h2>
          <div className="score-display" style={{ fontSize: '48px', fontWeight: 'bold', color: '#0066cc', margin: '20px 0' }}>
            {result.score || 'N/A'}
          </div>

          {result.description && (
            <div className="section">
              <h3>Descrição</h3>
              <p>{result.description}</p>
            </div>
          )}

          {result.financialHealth && (
            <div className="section">
              <h3>Saúde Financeira</h3>
              <p>{result.financialHealth}</p>
            </div>
          )}

          {result.strengths && (
            <div className="section">
              <h3>Pontos Fortes</h3>
              <ul>
                {result.strengths.map((s: string, i: number) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}

          {result.risks && (
            <div className="section">
              <h3>Riscos Identificados</h3>
              <ul>
                {result.risks.map((r: string, i: number) => (
                  <li key={i}>{r}</li>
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
          <label>Nome da Empresa *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Acme Corporation"
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label>Informações Adicionais</label>
          <textarea
            value={info}
            onChange={(e) => setInfo(e.target.value)}
            placeholder="Contexto, setor, região, informações relevantes..."
            rows={3}
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label>Relacionamento / Objetivo</label>
          <input
            type="text"
            value={relation}
            onChange={(e) => setRelation(e.target.value)}
            placeholder="Ex: Cliente em potencial, concorrente, parceiro..."
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label>Links para Pesquisa (um por linha)</label>
          <textarea
            value={links}
            onChange={(e) => setLinks(e.target.value)}
            placeholder="https://exemplo.com.br&#10;https://outro-link.com..."
            rows={2}
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label>
            <input
              type="checkbox"
              checked={deep}
              onChange={(e) => setDeep(e.target.checked)}
              disabled={loading}
            />
            Análise Profunda (Deep Mode) - Mais detalhes e contexto
          </label>
        </div>

        <div className="form-group">
          <label>Anexar Arquivos (PDF, DOCX, TXT)</label>
          <input
            type="file"
            multiple
            onChange={handleFileChange}
            accept=".pdf,.docx,.doc,.txt,.csv,.json"
            disabled={loading}
          />
          {files.length > 0 && <small>{files.length} arquivo(s) selecionado(s)</small>}
        </div>

        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Analisando...' : 'Analisar Empresa'}
        </button>
      </form>
    </div>
  );
}
