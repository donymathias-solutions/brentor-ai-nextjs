'use client';

import { useApp } from '@/app/contexts/AppContext';
import dynamic from 'next/dynamic';

const AnalysisTool = dynamic(() => import('./tools/AnalysisTool'));
const CompareTool = dynamic(() => import('./tools/CompareTool'));
const ChatTool = dynamic(() => import('./tools/ChatTool'));
const MyNewsTool = dynamic(() => import('./tools/MyNewsTool'));
const FocusTool = dynamic(() => import('./tools/FocusTool'));
const DisplayTool = dynamic(() => import('./tools/DisplayTool'));
const SolveTool = dynamic(() => import('./tools/SolveTool'));
const SettingsTool = dynamic(() => import('./tools/SettingsTool'));

export default function ToolsContainer() {
  const { currentTool } = useApp();

  const tools: Record<string, any> = {
    analysis: AnalysisTool,
    compare: CompareTool,
    chat: ChatTool,
    mynews: MyNewsTool,
    focus: FocusTool,
    display: DisplayTool,
    solve: SolveTool,
    settings: SettingsTool,
  };

  const DefaultView = () => (
    <div className="content">
      <div className="hero">
        <h1>Bem-vindo ao Brentor<span>.ai</span></h1>
        <p>Plataforma de análise estratégica de empresas com IA</p>
      </div>

      <div className="grid cols-2" style={{ marginTop: '32px' }}>
        <div className="sol-card">
          <h3>Analysis</h3>
          <p>Investigação profunda de empresas com web search, análise de dados e CNPJ.</p>
        </div>
        <div className="sol-card">
          <h3>Compare</h3>
          <p>Comparação lado-a-lado de múltiplas empresas com critérios customizados.</p>
        </div>
        <div className="sol-card">
          <h3>Chat</h3>
          <p>Assistente conversacional que sugere as melhores ferramentas para sua dúvida.</p>
        </div>
        <div className="sol-card">
          <h3>MyNews</h3>
          <p>Jornal personalizado com notícias sobre seus tópicos de interesse.</p>
        </div>
        <div className="sol-card">
          <h3>Focus</h3>
          <p>Síntese executiva de documentos, e-mails, relatórios e propostas.</p>
        </div>
        <div className="sol-card">
          <h3>Display</h3>
          <p>Gerador de slides, dashboards e relatórios profissionais baseado em dados.</p>
        </div>
        <div className="sol-card">
          <h3>Solve</h3>
          <p>Consultor estratégico que oferece direcionamento para resolver desafios.</p>
        </div>
        <div className="sol-card">
          <h3>Settings</h3>
          <p>Configure seu perfil para personalizar análises e recomendações.</p>
        </div>
      </div>
    </div>
  );

  const SelectedTool = tools[currentTool];

  return SelectedTool ? <SelectedTool /> : <DefaultView />;
}
