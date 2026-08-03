import { searchWeb, extractFileText, askClaude } from '@/lib/api-helpers';
import { extractJSON } from '@/lib/utils';
import { fetchCNPJ, fetchUrl, reviewResult } from '@/lib/helpers-additional';
import { PROMPTS } from '@/lib/prompts';

const MODEL_STANDARD = process.env.MODEL_STANDARD || 'claude-sonnet-4-6';

function findCNPJ(...texts: any[]): string | null {
  for (const t of texts) {
    const m = (t || '').match(/\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}/);
    if (m) return m[0];
  }
  return null;
}

export async function POST(req: Request) {
  const formData = await req.formData();

  let names: string[] = [];
  const namesStr = formData.get('names') as string;
  if (namesStr) {
    try {
      names = typeof namesStr === 'string' ? JSON.parse(namesStr) : namesStr;
    } catch {}
  }

  const reason = formData.get('reason') as string;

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

  if (!names || names.length < 2) {
    return Response.json(
      { ok: false, error: 'Informe ao menos duas empresas' },
      { status: 400 }
    );
  }

  try {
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

    // Build queries
    const queries = [
      names.map((n) => `"${n}"`).join(' vs ') + ` comparação mercado`,
      ...names.map(
        (n) => `"${n}" empresa CNPJ receita faturamento porte clientes`
      ),
      ...names.map(
        (n) => `"${n}" reclame aqui reclamações nota avaliação google clientes`
      ),
      ...names.map(
        (n) => `"${n}" redes sociais instagram linkedin presença digital reputação`
      ),
    ];

    const searchResults = await searchWeb(queries, 5, {
      maxQueries: 1 + names.length * 3,
    });

    // Query CNPJ for each company
    const cnpjBlocks = await Promise.all(
      names.map(async (n) => {
        const hits = searchResults.filter((r) =>
          r.toLowerCase().includes(n.toLowerCase())
        );
        const c = findCNPJ(...hits.slice(0, 5));
        return c ? await fetchCNPJ(c) : null;
      })
    );
    cnpjBlocks.filter((b: any): b is string => b !== null).forEach((b) => searchResults.unshift(b));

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
        : '';

    const systemPrompt =
      PROMPTS.compare('') +
      (context ? `\n--- CONTEXTO DO USUÁRIO ---\n${JSON.stringify(context)}\n---\n` : '');

    const userMsg = `Compare as empresas: ${names.join(', ')}
Objetivo: ${reason || 'análise competitiva geral'}
${fileBlock}${webBlock}

IMPORTANTE: Use APENAS dados das fontes. Não invente.

Retorne JSON:
{
  "companies": [
    {
      "name": "nome oficial",
      "sector": "setor ou null",
      "region": "região de atuação ou null",
      "employees": "porte/colaboradores ou null",
      "revenue": "receita ou null",
      "founded": "ano ou null",
      "marketShare": número ou null,
      "growth": número ou null,
      "nps": número ou null,
      "score": número 0-100,
      "strengths": ["ponto forte"],
      "weaknesses": ["fraqueza"],
      "reputation": "avaliação ou null",
      "customerSentiment": "POSITIVO/NEUTRO/NEGATIVO/MISTO ou null",
      "ratings": [{"platform": "Reclame Aqui", "score": "nota"}] ou null,
      "socialPresence": "resumo ou null",
      "cnpjStatus": "situação cadastral ou null",
      "compliance": "situação regulatória ou null",
      "riskLevel": "BAIXO/MÉDIO/ALTO ou null",
      "differentials": "principais diferenciais",
      "known": true
    }
  ],
  "criteria": [
    {
      "name": "nome do critério (ex: Solidez financeira)",
      "description": "o que avalia",
      "scores": [nota para empresa 1, nota para empresa 2],
      "winner": índice da empresa vencedora,
      "analysis": "justificativa"
    }
  ],
  "winner": índice da empresa vencedora geral,
  "summary": "análise comparativa em 3-4 parágrafos",
  "recommendation": "recomendação detalhada em 2-3 frases",
  "risks": ["risco 1"],
  "sources": ["fonte real utilizada"]
}`;

    const raw = await askClaude(
      systemPrompt,
      userMsg,
      MODEL_STANDARD,
      9000,
      { effort: 'medium' }
    );

    let result = extractJSON(raw);
    result = await reviewResult(
      result,
      `Comparação entre as empresas: ${names.join(', ')}. Objetivo: ${reason || 'análise competitiva'}. Todo conteúdo sobre essas empresas.`,
      9000
    );

    return Response.json({ ok: true, ...result });
  } catch (e: any) {
    console.error('[compare]', e.message);
    return Response.json(
      { ok: false, error: e.message },
      { status: 500 }
    );
  }
}
