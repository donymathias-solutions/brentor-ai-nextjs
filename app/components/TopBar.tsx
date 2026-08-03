'use client';

import { useApp } from '@/app/contexts/AppContext';
import { useState } from 'react';

const toolTitles: Record<string, string> = {
  analysis: 'Análise de Empresa',
  compare: 'Comparar Empresas',
  chat: 'Chat Inteligente',
  mynews: 'Meu Jornal',
  focus: 'Síntese de Documentos',
  display: 'Gerar Apresentações',
  solve: 'Consultor Estratégico',
  settings: 'Configurações',
};

export default function TopBar() {
  const { currentTool, loading, error } = useApp();
  const [showProfile, setShowProfile] = useState(false);

  const title = toolTitles[currentTool] || 'Brentor.ai';

  return (
    <div className="topbar">
      <div className="page-title">
        {title}
        {loading && <small style={{ color: '#888' }}>Processando...</small>}
      </div>
      {error && (
        <div className="error-banner" style={{ flex: 1, marginLeft: '20px', marginRight: '20px', padding: '8px 12px', background: '#fee', borderRadius: '4px', color: '#c00', fontSize: '12px' }}>
          {error}
        </div>
      )}
      <div className="spacer" />
      <button
        className="avatar"
        onClick={() => setShowProfile(!showProfile)}
        title="Perfil do usuário"
      >
        BN
      </button>
      {showProfile && (
        <div style={{
          position: 'absolute',
          top: '52px',
          right: '12px',
          background: '#fff',
          border: '1px solid #ddd',
          borderRadius: '4px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          zIndex: 1000,
          minWidth: '160px'
        }}>
          <a href="#" style={{ display: 'block', padding: '8px 12px', color: '#333', textDecoration: 'none', fontSize: '12px' }} onClick={(e) => { e.preventDefault(); }}>
            Ver Perfil
          </a>
          <a href="#" style={{ display: 'block', padding: '8px 12px', color: '#333', textDecoration: 'none', fontSize: '12px', borderTop: '1px solid #eee' }} onClick={(e) => { e.preventDefault(); }}>
            Logout
          </a>
        </div>
      )}
    </div>
  );
}
