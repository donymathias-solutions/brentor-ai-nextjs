'use client';

import { useApp } from '@/app/contexts/AppContext';
import { useState } from 'react';

export default function DisplayTool() {
  const { loading, setLoading, setError, lastResult, userContext } = useApp();
  const [topic, setTopic] = useState('');
  const [content, setContent] = useState('');
  const [outputType, setOutputType] = useState<'slides' | 'dash' | 'onepager' | 'report'>('slides');
  const [files, setFiles] = useState<File[]>([]);
  const [result, setResult] = useState<any>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() && !content.trim() && files.length === 0 && !lastResult) {
      setError('Informe um tema, conteúdo ou selecione um resultado anterior');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('topic', topic);
      formData.append('content', content);
      formData.append('outputType', outputType);
      if (lastResult) formData.append('seed', JSON.stringify(lastResult));
      if (userContext.filled) formData.append('context', JSON.stringify(userContext));
      files.forEach((f) => formData.append('files', f));

      const res = await fetch('/api/display', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Erro na geração');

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
          {result.subtitle && <p style={{ color: '#666', marginBottom: '20px' }}>{result.subtitle}</p>}

          {outputType === 'slides' && result.slides && (
            <div>
              <h3>Slides Gerados ({result.slides.length})</h3>
              {result.slides.map((slide: any, i: number) => (
                <div key={i} style={{ marginBottom: '24px', padding: '16px', background: '#f5f5f5', borderRadius: '4px' }}>
                  <p style={{ fontSize: '12px', color: '#999', margin: '0 0 8px' }}>
                    Slide {i + 1} · Layout: {slide.layout}
                  </p>
                  <h4>{slide.title}</h4>
                  {slide.subtitle && <p style={{ margin: '4px 0 12px', color: '#666' }}>{slide.subtitle}</p>}
                  {slide.kpis && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '12px', marginTop: '12px' }}>
                      {slide.kpis.map((kpi: any, j: number) => (
                        <div key={j} style={{ padding: '8px', background: '#fff', borderRadius: '3px', textAlign: 'center' }}>
                          <div style={{ fontSize: '12px', color: '#666' }}>{kpi.label}</div>
                          <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#0066cc' }}>{kpi.value}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {outputType === 'dash' && result.kpis && (
            <div>
              <h3>Dashboard Executivo</h3>
              {result.summary && <p style={{ marginBottom: '20px' }}>{result.summary}</p>}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px' }}>
                {result.kpis.map((kpi: any, i: number) => (
                  <div key={i} style={{ padding: '16px', background: '#f5f5f5', borderRadius: '4px', textAlign: 'center' }}>
                    <p style={{ fontSize: '12px', color: '#666', margin: '0 0 8px' }}>{kpi.label}</p>
                    <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#0066cc', margin: 0 }}>{kpi.value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.sections && (
            <div style={{ marginTop: '20px' }}>
              {result.sections.map((section: any, i: number) => (
                <div key={i} className="section">
                  <h3>{section.title}</h3>
                  <p>{section.content}</p>
                </div>
              ))}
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
          <label>Tipo de Apresentação</label>
          <select value={outputType} onChange={(e) => setOutputType(e.target.value as any)} disabled={loading}>
            <option value="slides">Slides (PowerPoint-style)</option>
            <option value="dash">Dashboard Executivo</option>
            <option value="onepager">One-Pager</option>
            <option value="report">Relatório Completo</option>
          </select>
        </div>

        <div className="form-group">
          <label>Tema Principal</label>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Ex: Expansão de mercado, análise de riscos..."
            disabled={loading}
          />
          {lastResult && (
            <small style={{ display: 'block', marginTop: '4px', color: '#0066cc', cursor: 'pointer' }}>
              ✓ Usando resultado anterior como base
            </small>
          )}
        </div>

        <div className="form-group">
          <label>Conteúdo Adicional</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Dados, estatísticas, pontos específicos a incluir..."
            rows={3}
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
          {loading ? 'Gerando...' : 'Gerar Apresentação'}
        </button>
      </form>
    </div>
  );
}
