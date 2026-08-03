# 🚀 Deployment Lovable — Brentor.ai

## Pré-requisitos

- ✅ Next.js 16.2.12 build otimizado
- ✅ Node.js 20+ instalado
- ✅ Git repositório inicializado
- ✅ Variáveis de ambiente (.env) configuradas

## Arquitetura Pronta

```
Brentor.ai (Next.js 16)
├─ Frontend React (14 componentes)
│  ├─ SidebarNav (7 tools + settings)
│  ├─ TopBar (title dinâmico + error banner)
│  ├─ ToolsContainer (router)
│  ├─ 8 Tool Components (Analysis, Compare, Chat, MyNews, Focus, Display, Solve, Settings)
│  └─ AppContext (state management)
├─ API Endpoints (11 rotas)
│  ├─ /api/analyze (POST) - Análise de empresas
│  ├─ /api/compare (POST) - Comparação de empresas
│  ├─ /api/chat (POST) - Chat conversacional
│  ├─ /api/mynews (POST) - Jornal personalizado
│  ├─ /api/focus (POST) - Síntese de documentos
│  ├─ /api/display (POST) - Gerador de apresentações
│  ├─ /api/solve (POST) - Consultor estratégico
│  ├─ /api/readnews (POST) - Leitura de notícias
│  ├─ /api/health (GET) - Status check
│  └─ /api/health/recheck (POST) - Health recheck
└─ Dependencies
   ├─ Anthropic SDK (Claude API)
   ├─ Tavily (Web Search)
   ├─ PDF Parse, Mammoth (File parsing)
   └─ React 19 + TypeScript

```

## Variáveis de Ambiente Necessárias

```bash
# Anthropic
ANTHROPIC_API_KEY=sk-ant-...

# Tavily Search
TAVILY_API_KEY=tvly-...

# Opcional: Configuration
NEXT_PUBLIC_APP_VERSION=1.0.0
```

## Build & Test Local

```bash
# Install dependencies
npm install

# Run development server
npm run dev
# Acesso: http://localhost:3000

# Production build
npm run build

# Start production server
npm start
```

## Deploy para Lovable

### Opção 1: GitHub + Lovable UI
1. Criar repositório no GitHub
2. Push do código:
   ```bash
   git remote add origin https://github.com/user/brentor-ai.git
   git branch -M main
   git push -u origin main
   ```
3. Acessar [Lovable Dashboard](https://lovable.dev)
4. Conectar GitHub
5. Selecionar repositório `brentor-ai`
6. Configurar variáveis de ambiente
7. Deploy automático

### Opção 2: Lovable CLI
```bash
# Instalar Lovable CLI
npm install -g lovable-cli

# Login
lovable login

# Deploy
lovable deploy

# Configurar secrets
lovable secrets set ANTHROPIC_API_KEY "sk-ant-..."
lovable secrets set TAVILY_API_KEY "tvly-..."
```

### Opção 3: Vercel (alternativa)
```bash
# Instalar Vercel CLI
npm install -g vercel

# Deploy
vercel

# Set environment variables
vercel env add ANTHROPIC_API_KEY
vercel env add TAVILY_API_KEY
```

## Verificação Pós-Deploy

```bash
# Testar endpoints
curl https://seu-app.lovable.dev/api/health
# Esperado: { "ok": true, "services": { "anthropic": true, "tavily": true } }

# Testar chat
curl -X POST https://seu-app.lovable.dev/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Olá!", "history": []}'
```

## Troubleshooting

### Erro: ANTHROPIC_API_KEY not found
- ✅ Verificar se a variável está configurada no Lovable/Vercel secrets
- ✅ Não colocar API key no .env.local ou .env.example

### Erro: Tavily API connection failed
- ✅ Verificar token TAVILY_API_KEY
- ✅ Verificar rate limits

### Build timeout
- ✅ Aumentar timeout do build para 60 min
- ✅ Verificar se dependencies foram instaladas corretamente

## Monitoramento

- **Health Check**: `GET /api/health/recheck` a cada 5 min
- **Error Tracking**: Verificar logs da plataforma (Lovable/Vercel)
- **Performance**: Usar Web Vitals dashboard

## Rollback

```bash
# Se houver problemas
git revert HEAD
git push origin main

# No Lovable/Vercel, será feito rollback automático
```

---

**Status**: ✅ Pronto para deploy
**Última atualização**: 2026-08-03
**Versão**: 1.0.0-beta

