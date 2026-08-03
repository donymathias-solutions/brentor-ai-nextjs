'use client';

import { useApp } from '@/app/contexts/AppContext';
import { useState } from 'react';

export default function CompareTool() {
  const { loading, setLoading, setError, userContext, setLastResult } = useApp();
  const [companies, setCompanies] = useState(['', '']);
  const [reason, setReason] = useState('');
  const [links, setLinks] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [result, setResult] = useState<any>(null);

  const handleCompanyChange = (index: number, value: string) => {
    const updated = [...companies];
    updated[index] = value;
    setCompanies(updated);
  };

  const addCompany = () => {
    if (companies.length < 5) {
      setCompanies([...companies, '']);
    }
  };

  const removeCompany = (index: number) => {
    if (companies.length > 2) {
      setCompanies(companies.filter((_, i) => i !== index));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const filled = companies.filter((c) => c.trim());
    if (filled.length < 2) {
      setError('Informe ao menos 2 empresas');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('names', JSON.stringify(filled));
      formData.append('reason', reason);
      if (links) formData.append('links', links);
      if (userContext.filled) formData.append('context', JSON.stringify(userContext));
      files.forEach((f) => formData.append('files', f));

      const res = await fetch('/api/compare', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Erro na comparação');

      setResult(data);
      setLastResult({ type: 'compare', cmp: data });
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
          <h2>Comparação: {companies.filter((c) => c).join(' vs ')}</h2>

          {result.summary && (
            <div className="section">
              <h3>Resumo Executivo</h3>
              <p>{result.summary}</p>
            </div>
          )}

          {result.companies && (
            <div className="grid cols-2" style={{ marginTop: '20px' }}>
              {result.companies.map((c: any, i: number) => (
                <div key={i} className="sol-card">
                  <h3>{c.name}</h3>
                  <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#0066cc', margin: '10px 0' }}>
                    {c.score || 'N/A'}
                  </div>
                  {c.sector && <p><strong>Setor:</strong> {c.sector}</p>}
                  {c.employees && <p><strong>Colaboradores:</strong> {c.employees}</p>}
                  {c.strengths && (
                    <div>
                      <strong>Pontos Fortes:</strong>
                      <ul>
                        {c.strengths.map((s: string, j: number) => (
                          <li key={j}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {result.criteria && (
            <div className="section">
              <h3>Análise por Critério</h3>
              {result.criteria.map((crit: any, i: number) => (
                <div key={i} style={{ marginBottom: '16px', padding: '12px', background: '#f5f5f5', borderRadius: '4px' }}>
                  <strong>{crit.name}</strong>
                  <p style={{ fontSize: '12px', margin: '4px 0 8px' }}>{crit.description}</p>
                  <p>{crit.analysis}</p>
                </div>
              ))}
            </div>
          )}

          {result.recommendation && (
            <div className="section">
              <h3>Recomendação</h3>
              <p>{result.recommendation}</p>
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
          <label>Empresas para Comparar (mín. 2, máx. 5)</label>
          {companies.map((company, index) => (
            <div key={index} style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
              <input
                type="text"
                value={company}
                onChange={(e) => handleCompanyChange(index, e.target.value)}
                placeholder={`Empresa ${index + 1}`}
                disabled={loading}
                style={{ flex: 1 }}
              />
              {companies.length > 2 && (
                <button
                  type="button"
                  onClick={() => removeCompany(index)}
                  disabled={loading}
                  style={{ padding: '6px 12px' }}
                >
                  ✕
                </button>
              )}
            </div>
          ))}
          {companies.length < 5 && (
            <button type="button" onClick={addCompany} disabled={loading} style={{ marginTop: '8px' }}>
              + Adicionar Empresa
            </button>
          )}
        </div>

        <div className="form-group">
          <label>Objetivo da Comparação</label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Por que está comparando? Ex: Escolher fornecedor, analisar concorrência..."
            rows={2}
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label>Links para Pesquisa</label>
          <textarea
            value={links}
            onChange={(e) => setLinks(e.target.value)}
            placeholder="URLs para cada empresa (um por linha)"
            rows={2}
            disabled={loading}
          />
        </div>

        <div className="form-group">
          <label>Anexar Arquivos</label>
          <input
            type="file"
            multiple
            onChange={handleFileChange}
            accept=".pdf,.docx,.doc,.txt"
            disabled={loading}
          />
          {files.length > 0 && <small>{files.length} arquivo(s) selecionado(s)</small>}
        </div>

        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Comparando...' : 'Comparar Empresas'}
        </button>
      </form>
    </div>
  );
}
