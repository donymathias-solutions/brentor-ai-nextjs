import { searchWeb, extractFileText, askClaude } from '@/lib/api-helpers';
import { extractJSON } from '@/lib/utils';
import { fetchUrl, reviewResult } from '@/lib/helpers-additional';

const MODEL_FAST = process.env.MODEL_FAST || 'claude-haiku-4-5-20251001';
const MODEL_ADVANCED = process.env.MODEL_ADVANCED || 'claude-sonnet-4-6';

export async function POST(req: Request) {
  const formData = await req.formData();
  const content = formData.get('content') as string;
  const objective = formData.get('objective') as string;
  const audience = formData.get('audience') as string;
  const version = formData.get('version') as string;
  const urlsJson = formData.get('urls') as string;

  let context: any = null;
  const contextStr = formData.get('context') as string;
  if (contextStr) {
    try {
      context = JSON.parse(contextStr);
    } catch {}
  }

  const isV2 = version === '2.0';
  const urls: string[] = urlsJson ? JSON.parse(urlsJson) : [];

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
    if (text) fileTexts.push(`[Arquivo: ${file.name}]\n${text}`);
  }

  // Fetch URLs
  const urlTexts: string[] = [];
  for (const url of urls.slice(0, 5)) {
    const { title, text, error } = await fetchUrl(url);
    if (!error && text) {
      urlTexts.push(
        `[URL: ${url}]\n${title ? 'Título: ' + title + '\n' : ''}${text}`
      );
    }
  }

  const fullContent = [
    content ? `[Conteúdo informado pelo usuário]\n${content}` : '',
    ...fileTexts,
    ...urlTexts,
  ]
    .filter(Boolean)
    .join('\n\n---\n\n');

  if (!fullContent.trim()) {
    return Response.json(
      { ok: false, error: 'Nenhum conteúdo para analisar' },
      { status: 400 }
    );
  }

  try {
    // Web verification
    const probe = (objective || '').slice(0, 80) || fullContent.replace(/\s+/g, ' ').slice(0, 100);
    const focusWeb = await searchWeb([`${probe} dados contexto`, `${probe} mercado informações atuais`], 4, {
      maxQueries: 2,
    });
    const focusWebBlock =
      focusWeb.length
        ? `\n--- DADOS DA WEB PARA VERIFICAÇÃO ---\n${focusWeb.slice(0, 8).join('\n\n')}\n---\n`
        : '';

    const system = `Você é um especialista em análise e síntese de conteúdo empresarial da Brentor.ai — ${
      isV2 ? 'versão 2.0 com análise estratégica profunda' : 'versão 1.0 com síntese objetiva'
    }.

REGRAS:
1. Focus é ferramenta de RESUMO para executivos: leitor é CEO. Tudo DIRETO e OBJETIVO — frases curtas, zero enrolação.
2. Extraia PONTOS-CHAVE sem perder informações principais — resumo sólido e fiel, mas ENXUTO.
3. Use EXCLUSIVAMENTE conteúdo fornecido e dados de verificação. NÃO invente dados ou números.
4. Quando web confirmar ou contradisser algo, registre no campo "verification" (apenas 3-4 pontos mais relevantes).
5. LIMITES RÍGIDOS: parágrafos máx 3 frases; bullets máx 15 palavras; listas máx 5 itens.
Responda em português do Brasil.
${context ? `\n--- CONTEXTO DO USUÁRIO ---\n${JSON.stringify(context)}\n---\n` : ''}`;

    const userMsg = isV2
      ? `Analise o seguinte conteúdo com profundidade estratégica. Identifique o tipo de conteúdo (documento/relatório, apresentação, e-mail/thread, proposta comercial, texto livre, ata de reunião, ou outro).
Audiência: ${audience || 'geral'}
Foco solicitado: ${objective || 'análise geral'}

CONTEÚDO:
${fullContent.slice(0, 20000)}
${focusWebBlock}
IMPORTANTE: Resultado é SÍNTESE, não relatório. Campos sem informação real ficam null.

Retorne JSON:
{
  "title": "título curto que identifica o assunto (máx 8 palavras, SEM mencionar 'Focus' ou ferramentas)",
  "document_type": "tipo de conteúdo identificado por você (máx 3 palavras)",
  "context": "o que é este documento, em 1 frase",
  "executive_summary": "síntese em 1-2 parágrafos curtos (máx 3 frases cada)",
  "key_points": ["ponto relevante (máx 15 palavras)"] — 3 a 6 pontos,
  "data_points": [{"metric": "nome", "value": "valor", "context": "máx 5 palavras"}] ou null — máx 5,
  "alerts": [{"level": "Crítico/Atenção", "description": "risco real (máx 15 palavras)"}] ou null — máx 3,
  "strategic_implications": "significado para ${audience || 'a gestão'} — máx 3 frases",
  "action_items": ["ação objetiva 1", "ação 2"] — máx 3,
  "strategic_questions": ["pergunta que fica em aberto"] ou null — máx 3,
  "verification": [{"point": "afirmação checada", "status": "confirmado/divergente/não verificado", "note": "máx 12 palavras"}] ou null,
  "focus_answer": ${objective ? '"resposta direta ao foco (máx 3 frases)"' : 'null'},
  "sources": ["fonte da web"] ou null
}`
      : `Faça síntese objetiva do seguinte conteúdo. Identifique o tipo de conteúdo (documento/relatório, apresentação, e-mail/thread, proposta comercial, texto livre, ata de reunião, ou outro).
Foco solicitado: ${objective || 'síntese geral'}

CONTEÚDO:
${fullContent.slice(0, 12000)}
${focusWebBlock}
IMPORTANTE: Resultado é SÍNTESE curta. Campos sem informação real ficam null.

Retorne JSON:
{
  "title": "título curto que identifica o assunto (máx 8 palavras, SEM mencionar 'Focus' ou ferramentas)",
  "document_type": "tipo de conteúdo identificado por você (máx 3 palavras)",
  "summary": "resumo executivo em 1 parágrafo direto (máx 4 frases)",
  "key_points": ["ponto relevante curto (máx 15 palavras)"] — 3 a 5 pontos,
  "data_points": [{"metric": "nome", "value": "valor", "context": "máx 5 palavras"}] ou null — máx 4,
  "action_items": ["ação objetiva 1"] — máx 3 ou null,
  "verification": [{"point": "afirmação checada", "status": "confirmado/divergente/não verificado", "note": "máx 12 palavras"}] ou null — máx 2,
  "focus_answer": ${objective ? '"resposta direta ao foco (máx 3 frases)"' : 'null'},
  "sources": ["fonte da web"] ou null
}`;

    const raw = await askClaude(
      system,
      userMsg,
      isV2 ? MODEL_ADVANCED : MODEL_FAST,
      isV2 ? 6000 : 3500,
      { effort: 'medium' }
    );

    let result = extractJSON(raw);
    result = await reviewResult(
      result,
      `Resumo executivo objetivo de um conteúdo (tipo identificado: "${result.document_type || 'documento'}"). Foco: ${objective || 'síntese geral'}. Só pode haver informações presentes no conteúdo original analisado.`,
      isV2 ? 6000 : 3500
    );

    return Response.json({
      ok: true,
      result,
      version,
      fileCount: files.length,
      urlCount: urls.length,
    });
  } catch (e: any) {
    console.error('[focus]', e.message);
    return Response.json(
      { ok: false, error: e.message },
      { status: 500 }
    );
  }
}
