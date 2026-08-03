import { searchWeb, extractFileText, askClaude } from '@/lib/api-helpers';
import { extractJSON } from '@/lib/utils';
import { fetchCNPJ, fetchUrl, reviewResult } from '@/lib/helpers-additional';
import { PROMPTS, LENS_MAP } from '@/lib/prompts';

const MODEL_STANDARD = process.env.MODEL_STANDARD || 'claude-sonnet-4-6';
const MODEL_ADVANCED = process.env.MODEL_ADVANCED || 'claude-sonnet-4-6';

function findCNPJ(...texts: any[]): string | null {
  for (const t of texts) {
    const m = (t || '').match(/\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}/);
    if (m) return m[0];
  }
  return null;
}

export async function POST(req: Request) {
  const formData = await req.formData();
  const name = formData.get('name') as string;
  const info = formData.get('info') as string;
  const relation = (formData.get('relation') as string) || 'outra';
  const deep = formData.get('deep') === '1' || formData.get('deep') === 'true';

  let links: string[] = [];
  const linksStr = formData.get('links') as string;
  if (linksStr) {
    try {
      links = typeof linksStr === 'string' ? JSON.parse(linksStr) : linksStr;
    } catch {}
  }

  let context: any = null;
  const contextStr = formData.get('context') as string;
  if (contextStr) {
    try {
      context = JSON.parse(contextStr);
    } catch {}
  }

  if (!name) {
    return Response.json(
      { ok: false, error: 'Nome da empresa obrigatório' },
      { status: 400 }
    );
  }

  try {
    const yr = new Date().getFullYear();

    // Extract files
    const files: any[] = [];
    for (const [key, value] of formData.entries()) {
      if (key === 'files' && value instanceof File) {
        files.push(value);
      }
    }

    const fileTexts: string[] = [];
    for (const file of files) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const text = await extractFileText(buffer, file.type, file.name);
      if (text) fileTexts.push(`[Arquivo anexado pelo usuário: ${file.name}]\n${text}`);
    }

    // Build search queries
    const baseQueries = [
      `"${name}" site oficial sobre empresa história fundação CNPJ razão social`,
      `"${name}" sócios diretoria quadro societário administração`,
      `"${name}" ${info || ''} mercado clientes produtos serviços endereço`,
      `"${name}" reclame aqui reclamações nota avaliação reputação clientes`,
      `"${name}" avaliações google comentários opiniões satisfação clientes`,
      `"${name}" instagram linkedin facebook redes sociais seguidores presença digital`,
    ];

    const deepQueries = deep
      ? [
          `"${name}" receita faturamento lucro balanço resultados financeiros ${yr}`,
          `"${name}" processos judiciais trabalhistas sanções multas`,
          `"${name}" ESG sustentabilidade compliance governança práticas ambientais`,
        ]
      : [];

    const cnpjQuery = `"${name}" CNPJ cadastro empresa`;
    const searchResults = await searchWeb(
      [...baseQueries, ...deepQueries, cnpjQuery],
      deep ? 8 : 6,
      { maxQueries: deep ? 10 : 7, depth: deep ? 'advanced' : 'basic' }
    );

    // Query CNPJ if found
    const cnpjFound = findCNPJ(info, name, ...searchResults.slice(0, 15));
    const cnpjData = cnpjFound ? await fetchCNPJ(cnpjFound) : null;
    if (cnpjData) searchResults.unshift(cnpjData);

    // Fetch links
    const linkResults: string[] = [];
    if (links && links.length) {
      const fetches = await Promise.allSettled(
        links.slice(0, 5).map((u) => fetchUrl(u))
      );
      fetches.forEach((r) => {
        if (r.status === 'fulfilled' && r.value.text) {
          linkResults.push(
            `[Link fornecido: ${r.value.title || r.value.url}]\n${r.value.text}\nFonte: ${r.value.url}`
          );
        }
      });
    }

    const fileBlock =
      fileTexts.length
        ? '\n--- ARQUIVO(S) ANEXADO(S) PELO USUÁRIO (fonte primária — prioridade sobre a web) ---\n' +
          fileTexts.join('\n\n') +
          '\n---\n'
        : '';

    const allResults = [...linkResults, ...searchResults];
    const webBlock =
      allResults.length
        ? '\n--- DADOS COLETADOS DA INTERNET E LINKS FORNECIDOS ---\n' +
          allResults.join('\n\n') +
          '\n---\n'
        : fileTexts.length
          ? ''
          : '\n[ATENÇÃO: Nenhuma fonte web disponível. Marque todos os campos como null.]\n';

    // Build deep sections if needed
    const deepSections = deep
      ? `
  "dueDiligence": {
    "overallRisk": "BAIXO/MÉDIO/ALTO — avaliação baseada nas fontes",
    "riskJustification": "justificativa em 2-3 frases baseada nos dados encontrados",
    "financialHealth": {
      "status": "SAUDÁVEL/ATENÇÃO/CRÍTICO ou null se sem dados",
      "indicators": ["indicador encontrado nas fontes"],
      "debt": "informações sobre endividamento ou null",
      "profitability": "informações sobre lucro ou null"
    },
    "compliance": {
      "status": "REGULAR/IRREGULAR/INCONCLUSIVO ou null",
      "cnpjStatus": "situação cadastral (ativa/baixada/suspensa) ou null",
      "taxIssues": "pendências fiscais ou null",
      "regulatoryIssues": "problemas regulatórios ou null",
      "certifications": ["certificação encontrada"] ou null
    },
    "esg": {
      "environmental": "práticas ambientais ou null",
      "social": "práticas sociais/trabalhistas ou null",
      "governance": "práticas de governança ou null",
      "esgScore": "nota ESG ou null",
      "controversies": ["controvérsia"] ou null
    },
    "legal": {
      "lawsuits": "processos judiciais ou null",
      "laborIssues": "questões trabalhistas ou null",
      "consumerComplaints": "reclamações ou null",
      "sanctions": "sanções/penalidades ou null"
    },
    "governance": {
      "boardStructure": "informações sobre conselho ou null",
      "transparency": "nível de transparência ou null",
      "auditedBy": "empresa de auditoria ou null",
      "listedExchange": "bolsa ou null"
    }
  },
`
      : '';

    const systemPrompt =
      PROMPTS.analysis(deep, '') +
      (context ? `\n--- CONTEXTO DO USUÁRIO ---\n${JSON.stringify(context)}\n---\n` : '');

    const userMsg = `Investigue a empresa: "${name}"
Contexto: ${relation} — ${LENS_MAP[relation as keyof typeof LENS_MAP] || LENS_MAP.outra}
Informações do usuário: ${info || 'nenhuma'}
${deep ? 'MODO: Deep Analysis (due diligence completa — compliance, ESG, saúde financeira, riscos jurídicos)' : ''}
${fileBlock}${webBlock}

IMPORTANTE: Baseie-se APENAS nos dados coletados. Extraia o máximo de informações reais.

Retorne um JSON com exatamente esta estrutura (use null para QUALQUER campo sem informação nas fontes):
{
  "name": "razão social ou nome oficial",
  "tradeName": "nome fantasia ou null",
  "cnpj": "CNPJ se encontrado ou null",
  "sector": "setor / segmento de atuação",
  "description": "descrição da empresa em 2-3 frases",
  "address": {
    "street": "endereço completo ou null",
    "city": "cidade ou null",
    "state": "estado / UF ou null",
    "country": "país ou null",
    "cep": "CEP ou null"
  },
  "contacts": {
    "website": "site oficial ou null",
    "phone": "telefone principal ou null",
    "email": "email de contato ou null",
    "instagram": "perfil Instagram ou null",
    "facebook": "perfil Facebook ou null",
    "linkedin": "perfil LinkedIn ou null",
    "otherSocial": ["outros perfis"] ou null
  },
  "corporate": {
    "founded": "ano de fundação ou null",
    "founders": "fundador(es) ou null",
    "partners": ["sócio/diretor — cargo"] ou null,
    "legalNature": "natureza jurídica (LTDA, S/A, etc) ou null",
    "capitalStock": "capital social ou null",
    "subsidiaries": ["subsidiárias"] ou null,
    "parentCompany": "empresa controladora ou null"
  },
  "operations": {
    "employees": "número de colaboradores ou null",
    "size": "porte (MEI, ME, EPP, etc) ou null",
    "products": ["produto/serviço"],
    "mainClients": ["cliente"] ou null,
    "mainSuppliers": ["fornecedor"] ou null,
    "regions": "regiões ou null",
    "competitors": ["concorrente"] ou null
  },
  "financial": {
    "revenue": "receita ou null — NÃO ESTIME",
    "revTrend": [valores históricos] ou null,
    "growth": "crescimento ou null",
    "marketShare": "participação de mercado ou null",
    "stockTicker": "código na bolsa ou null",
    "financialNotes": "informações financeiras adicionais ou null"
  },
  "reputation": {
    "highlights": ["destaque positivo"],
    "risks": ["risco ou ponto de atenção"],
    "awards": ["prêmio"] ou null,
    "lawsuits": "processos ou null",
    "reclameAqui": "nota ou null",
    "nps": "NPS ou null"
  },
  "customerFeedback": {
    "overallSentiment": "POSITIVO/NEUTRO/NEGATIVO/MISTO ou null",
    "ratings": [{"platform": "Reclame Aqui / Google", "score": "nota"}] ou null,
    "commonComplaints": ["tema de reclamação"] ou null,
    "commonPraises": ["elogio"] ou null,
    "responseQuality": "como responde reclamações ou null"
  },
  "socialPresence": {
    "summary": "avaliação geral ou null",
    "profiles": [{"platform": "Instagram", "handle": "@perfil", "followers": "seguidores", "activity": "nível"}] ou null,
    "contentStrategy": "tipo de conteúdo ou null"
  },
  "recentNews": [
    {"title": "título", "summary": "resumo", "source": "fonte", "date": "data"}
  ] ou null,
${deepSections}
  "summary": "resumo investigativo em ${deep ? '4-6' : '3-4'} parágrafos. Baseado APENAS nas fontes.",
  "score": número 0-100 (confiabilidade geral),
  "sparse": boolean,
  "sources": ["fonte real utilizada"]
}`;

    const raw = await askClaude(
      systemPrompt,
      userMsg,
      deep ? MODEL_ADVANCED : MODEL_STANDARD,
      deep ? 12000 : 8000,
      { effort: 'medium' }
    );

    let company = extractJSON(raw);
    company = await reviewResult(
      company,
      `Dossiê investigativo da empresa "${name}" (relação: ${relation}). Todo o conteúdo deve ser sobre essa empresa.`,
      deep ? 12000 : 8000
    );

    company.known = true;
    company.input = name;
    company._deep = !!deep;

    return Response.json({ ok: true, company });
  } catch (e: any) {
    console.error('[analyze]', e.message);
    return Response.json(
      { ok: false, error: e.message },
      { status: 500 }
    );
  }
}
