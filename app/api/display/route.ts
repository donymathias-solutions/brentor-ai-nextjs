import { searchWeb, extractFileText, askClaude } from '@/lib/api-helpers';
import { extractJSON } from '@/lib/utils';
import { reviewResult } from '@/lib/helpers-additional';

const MODEL_STANDARD = process.env.MODEL_STANDARD || 'claude-sonnet-4-6';

export async function POST(req: Request) {
  const formData = await req.formData();
  const topic = formData.get('topic') as string;
  const content = formData.get('content') as string;
  const outputType = formData.get('outputType') as string;

  let seed: any = null;
  const seedStr = formData.get('seed') as string;
  if (seedStr) {
    try {
      seed = JSON.parse(seedStr);
    } catch {}
  }

  let context: any = null;
  const contextStr = formData.get('context') as string;
  if (contextStr) {
    try {
      context = JSON.parse(contextStr);
    } catch {}
  }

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

  const fileBlock =
    fileTexts.length
      ? `\n--- ARQUIVO(S) ANEXADO(S) PELO USUÁRIO ---\n${fileTexts.join('\n\n').slice(0, 24000)}\n---\n`
      : '';

  const searchProbe =
    topic ||
    (fileTexts[0]?.replace(/\s+/g, ' ').slice(0, 120) || '') ||
    (content?.slice(0, 120) || '') ||
    '';
  const topicLabel =
    topic ||
    (fileTexts.length
      ? 'o conteúdo do arquivo anexado pelo usuário'
      : content
        ? content.slice(0, 60)
        : 'o tema informado');

  try {
    // Search for data
    const isCompareSeed = seed?.type === 'compare' && seed.cmp?.companies?.length;
    const cmpNames = isCompareSeed ? seed.cmp.companies.map((c: any) => c.name) : [];
    const searchQueries = isCompareSeed
      ? [
          `${cmpNames.join(' vs ')} comparação dados`,
          ...cmpNames.map((n: string) => `"${n}" empresa dados números mercado reputação`),
        ]
      : [
          `${searchProbe} dados estatísticas números`,
          `${searchProbe} mercado tendências`,
          `${searchProbe} análise informações relevantes`,
        ];

    const webData = await searchWeb(searchQueries, 5, { includeImages: true });
    const webBlock =
      webData.length
        ? `\n--- DADOS COLETADOS DA WEB ---\n${webData.slice(0, 20).join('\n\n')}\n---\n`
        : '';
    const webImages = (webData.images || []).slice(0, 12);

    let logoImages: string[] = [];
    if (!isCompareSeed && searchProbe) {
      const logoData = await searchWeb(
        [`"${searchProbe}" logo oficial site:wikipedia.org OR logo png`],
        5,
        { includeImages: true }
      );
      logoImages = (logoData.images || []).slice(0, 4);
    }

    const imgBlockParts = [];
    if (logoImages.length) {
      imgBlockParts.push(
        `LOGOTIPO CANDIDATO (possível logo oficial — use SOMENTE se for claramente um logotipo limpo):\n${logoImages.map((u, i) => `LOGO_${i + 1}: ${u}`).join('\n')}`
      );
    }
    if (webImages.length) {
      imgBlockParts.push(
        `IMAGENS DISPONÍVEIS (URLs reais da web — use em slides/seções quando fizer sentido):\n${webImages.map((u, i) => `IMG_${i + 1}: ${u}`).join('\n')}`
      );
    }
    const imgBlock =
      imgBlockParts.length ? `\n--- ${imgBlockParts.join('\n\n---\n\n')}\n---\n` : '';

    const system = `Você é um diretor de comunicação empresarial da Brentor.ai. Cria materiais visuais profissionais, ricos em dados e impactantes.

REGRAS ABSOLUTAS:
1. Use EXCLUSIVAMENTE dados dos DADOS COLETADOS e conteúdo fornecido. NÃO invente números ou estatísticas.
2. Se não tem dado exato, descreva qualitativamente — NUNCA crie números fictícios.
3. Todo conteúdo ESPECÍFICO ao tema — proibido textos genéricos.
4. Cada seção/slide tem substância real com informação concreta.
5. Em português do Brasil, linguagem executiva, clara e profissional.
6. Inclua fontes quando citar dados.
${context ? `\n--- CONTEXTO DO USUÁRIO ---\n${JSON.stringify(context)}\n---\n` : ''}`;

    let seedContext = '';
    if (seed?.type === 'analysis' && seed.company) {
      const co = seed.company;
      seedContext = `\n--- DADOS DA ANÁLISE ---\nEmpresa: ${co.name}\nSetor: ${co.sector || 'N/A'}\nDescrição: ${co.description || ''}\n---\n`;
    } else if (seed?.type === 'compare' && seed.cmp?.companies?.length) {
      seedContext = `\n--- DADOS DA COMPARAÇÃO ---\nEmpresas comparadas: ${cmpNames.join(', ')}\nResumo: ${seed.cmp.summary || ''}\n---\n`;
    }

    const fullContext = `${fileBlock}${webBlock}${imgBlock}${seedContext}`;

    let userMsg = '';
    if (outputType === 'slides') {
      userMsg = `Crie uma APRESENTAÇÃO DE SLIDES profissional (8-12 slides) sobre: "${topicLabel}"
${fullContext}

Layouts: cover, image_split, kpi, chart_bar, chart_donut, meter, icon_grid, bullets, timeline, closing.
Use MÍNIMO 6 tipos diferentes. Comece com cover, termine com closing. Use dados REAIS.

Retorne JSON com estrutura de slides:
{
  "title": "título impactante",
  "subtitle": "subtítulo curto",
  "date": "${new Date().toLocaleDateString('pt-BR')}",
  "slides": [
    {"layout": "cover", "kicker": "ABERTURA", "title": "título", "subtitle": "subtítulo"},
    {"layout": "kpi", "kicker": "PANORAMA", "title": "Indicadores", "kpis": [{"label": "Receita", "value": "R$ 36 bi", "trend": "up"}]},
    {"layout": "chart_bar", "kicker": "MERCADO", "title": "Participação", "chart": {"items": [{"label": "Segmento A", "value": 65, "display": "65%"}]}}
  ],
  "sources": ["fonte 1"]
}`;
    } else if (outputType === 'dash') {
      userMsg = `Crie um DASHBOARD EXECUTIVO para DIRETORIA sobre: "${topicLabel}"
${fullContext}

Dashboard é VISUAL: leitura instantânea, zero texto longo. Use KPIs com dados REAIS.

Retorne JSON:
{
  "title": "título curto",
  "subtitle": "contexto",
  "summary": "máx 3 frases",
  "kpis": [{"label": "indicador", "value": "valor", "trend": "up"}],
  "categories": [{"name": "categoria", "items": [{"label": "item", "value": 65, "display": "65%"}]}],
  "distribution": [{"label": "segmento", "value": 42, "color": "#3b82f6"}],
  "highlights": [{"type": "positive", "text": "frase curta com dado"}],
  "insights": ["insight 1", "insight 2"],
  "sources": ["fonte 1"]
}`;
    } else {
      userMsg = `Crie um RELATÓRIO EXECUTIVO profissional sobre: "${topicLabel}"
${fullContext}

Retorne JSON:
{
  "title": "título",
  "subtitle": "contexto",
  "executive_summary": "2-3 parágrafos com dados reais",
  "kpis": [{"label": "indicador", "value": "valor"}],
  "sections": [{"title": "seção", "content": "2-3 parágrafos densos", "highlights": ["ponto-chave com dado"]}],
  "key_findings": [{"finding": "achado com dado", "impact": "alto"}],
  "risks": [{"risk": "descrição", "severity": "alto"}],
  "recommendations": [{"title": "recomendação", "description": "explicação"}],
  "sources": ["fonte 1"]
}`;
    }

    const maxTok =
      outputType === 'slides' ? 8500 : outputType === 'dash' ? 7000 : 6500;
    const raw = await askClaude(system, userMsg, MODEL_STANDARD, maxTok, {
      effort: 'medium',
    });

    let result = extractJSON(raw);
    result = await reviewResult(
      result,
      `Material visual (${outputType}) sobre: "${topicLabel}". Deve ter dados REAIS.`,
      maxTok
    );

    // Filter empty slides for slide output
    if (outputType === 'slides' && Array.isArray(result.slides)) {
      result.slides = result.slides.filter((s: any) => {
        if (s.layout === 'cover') return true;
        if (s.layout === 'kpi' && (s.kpis || []).length > 0) return true;
        if (s.layout === 'chart_bar' && (s.chart?.items || []).length > 0) return true;
        if (s.layout === 'chart_donut' && (s.chart?.segments || []).length > 0) return true;
        if (s.layout === 'bullets' && (s.bullets || []).length > 0) return true;
        return true;
      });
    }

    result._outputType = outputType;
    result._sources = webData.length;

    return Response.json({ ok: true, result });
  } catch (e: any) {
    console.error('[display]', e.message);
    return Response.json(
      { ok: false, error: e.message },
      { status: 500 }
    );
  }
}
