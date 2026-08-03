'use client';

import { useApp } from '@/app/contexts/AppContext';
import { useState } from 'react';

export default function SidebarNav() {
  const { currentTool, setCurrentTool } = useApp();
  const [expanded, setExpanded] = useState(true);

  const tools = [
    { id: 'analysis', label: 'Analysis', icon: 'chart' },
    { id: 'compare', label: 'Compare', icon: 'scale' },
    { id: 'chat', label: 'Chat', icon: 'message' },
    { id: 'mynews', label: 'MyNews', icon: 'newspaper' },
    { id: 'focus', label: 'Focus', icon: 'target' },
    { id: 'display', label: 'Display', icon: 'presentation' },
    { id: 'solve', label: 'Solve', icon: 'lightbulb' },
  ];

  const handleToolClick = (toolId: string) => {
    setCurrentTool(toolId);
  };

  return (
    <div className="sidebar">
      <div className="brand">
        <div className="mark">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2L2 7v10c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-10-5z" fill="currentColor" />
          </svg>
        </div>
        <div className="name">Brentor<span className="dot">.</span><b>ai</b></div>
      </div>

      <nav>
        <div className="nav-group">Ferramentas</div>
        {tools.map((tool) => (
          <button
            key={tool.id}
            className={`nav-item ${currentTool === tool.id ? 'active' : ''}`}
            onClick={() => handleToolClick(tool.id)}
            title={tool.label}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {tool.icon === 'chart' && <path d="M3 3v18h18" />}
              {tool.icon === 'scale' && <path d="M12 2v20M2 6h20M2 18h20" />}
              {tool.icon === 'message' && <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />}
              {tool.icon === 'newspaper' && <path d="M4 4h16v12H4z M6 20h12" />}
              {tool.icon === 'target' && <circle cx="12" cy="12" r="10" />}
              {tool.icon === 'presentation' && <rect x="2" y="2" width="20" height="14" rx="2" />}
              {tool.icon === 'lightbulb' && <path d="M9 18h6v2H9zM5 14h14v2H5z" />}
            </svg>
            {expanded && tool.label}
          </button>
        ))}
      </nav>

      <div className="nav-group" style={{ marginTop: 'auto' }}>Configuração</div>
      <button
        className={`nav-item ${currentTool === 'settings' ? 'active' : ''}`}
        onClick={() => handleToolClick('settings')}
        title="Configurações"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="3" />
          <path d="M12 1v6m0 6v6M4.22 4.22l4.24 4.24m5.08 5.08l4.24 4.24M1 12h6m6 0h6M4.22 19.78l4.24-4.24m5.08-5.08l4.24-4.24" />
        </svg>
        {expanded && 'Settings'}
      </button>
    </div>
  );
}
