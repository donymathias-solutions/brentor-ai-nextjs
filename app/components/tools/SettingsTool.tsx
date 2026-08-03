'use client';

import { useApp } from '@/app/contexts/AppContext';

export default function SettingsTool() {
  const { userContext, setUserContext } = useApp();

  const handleChange = (field: string, value: string) => {
    setUserContext({
      ...userContext,
      [field]: value,
      filled: true,
    });
  };

  return (
    <div className="content">
      <div className="form-card" style={{ maxWidth: '600px' }}>
        <h2>Configurações do Usuário</h2>
        <p style={{ color: '#666', marginBottom: '24px' }}>
          Essas informações personalizam as análises e sugestões do Brentor.ai
        </p>

        <div className="form-group">
          <label>Nome da Sua Empresa</label>
          <input
            type="text"
            value={userContext.companyName || ''}
            onChange={(e) => handleChange('companyName', e.target.value)}
            placeholder="Ex: Acme Solutions"
          />
        </div>

        <div className="form-group">
          <label>Setor / Indústria</label>
          <input
            type="text"
            value={userContext.sector || ''}
            onChange={(e) => handleChange('sector', e.target.value)}
            placeholder="Ex: Tecnologia, Financeiro, Varejo..."
          />
        </div>

        <div className="form-group">
          <label>Porte da Empresa</label>
          <select
            value={userContext.size || ''}
            onChange={(e) => handleChange('size', e.target.value)}
          >
            <option value="">Selecione...</option>
            <option value="Microempresa">Microempresa (até 9 colaboradores)</option>
            <option value="Pequena">Pequena (10-49 colaboradores)</option>
            <option value="Média">Média (50-249 colaboradores)</option>
            <option value="Grande">Grande (250+ colaboradores)</option>
          </select>
        </div>

        <div className="form-group">
          <label>Região / Localização</label>
          <input
            type="text"
            value={userContext.region || ''}
            onChange={(e) => handleChange('region', e.target.value)}
            placeholder="Ex: São Paulo, Brasil"
          />
        </div>

        <div className="form-group">
          <label>Seu Cargo</label>
          <input
            type="text"
            value={userContext.role || ''}
            onChange={(e) => handleChange('role', e.target.value)}
            placeholder="Ex: CEO, Gerente de Operações..."
          />
        </div>

        <div className="form-group">
          <label>Área de Responsabilidade</label>
          <input
            type="text"
            value={userContext.area || ''}
            onChange={(e) => handleChange('area', e.target.value)}
            placeholder="Ex: Estratégia, Vendas, Tecnologia..."
          />
        </div>

        <div className="form-group">
          <label>Desafios Atuais</label>
          <textarea
            value={userContext.challenges || ''}
            onChange={(e) => handleChange('challenges', e.target.value)}
            placeholder="Quais são seus maiores desafios? Ex: Crescimento, retenção de talentos, otimização de custos..."
            rows={3}
          />
        </div>

        <div className="form-group">
          <label>Diferenciais da Sua Empresa</label>
          <textarea
            value={userContext.differentials || ''}
            onChange={(e) => handleChange('differentials', e.target.value)}
            placeholder="O que torna sua empresa única? Ex: Inovação, atendimento, eficiência..."
            rows={3}
          />
        </div>

        <div style={{
          marginTop: '24px',
          padding: '12px',
          background: '#e8f4f8',
          borderRadius: '4px',
          borderLeft: '4px solid #0066cc'
        }}>
          <p style={{ margin: '0', fontSize: '13px', color: '#0066cc' }}>
            ✓ Configurações salvas localmente no seu navegador
          </p>
        </div>
      </div>
    </div>
  );
}
