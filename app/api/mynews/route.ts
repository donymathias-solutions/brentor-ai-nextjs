import { askClaude, fetchOgImage } from '@/lib/api-helpers';
import { extractJSON } from '@/lib/utils';
import { searchNewsArticles, isHomepageUrl, isBrazilianHost, NewsQuery } from '@/lib/news-helpers';
import { BR_QUERY_VARIANTS, INT_QUERY_VARIANTS, BR_NEWS_DOMAINS } from '@/lib/prompts';

const MODEL_STANDARD = process.env.MODEL_STANDARD || 'claude-sonnet-4-6';
const MODEL_ADVANCED = process.env.MODEL_ADVANCED || 'claude-sonnet-4-6';

export async function POST(req: Request) {
  const body = await req.json();
  let { topics, scope, version, context, userName, exclude } = body;

  if (typeof context === 'string') {
    try {
      context = JSON.parse(context);
    } catch {
      context = null;
    }
  }

  const isV2 = version === '2.0';
  const safeScope = isV2 ? (['br', 'intl', 'both'].includes(scope) ? scope : 'br') : 'br';
  const topicList = Array.isArray(topics)
    ? topics.map((t: any) => (t || '').toString().trim()).filter(Boolean).slice(0, 10)
    : [];

  if (!topicList.length) {
    return Response.json(
      { ok: false, error: 'Informe ao menos um tema de interesse' },
      { status: 400 }
    );
  }

  if (!process.env.TAVILY_API_KEY) {
    return Response.json(
      { ok: false, error: 'Busca de notícias indisponível no momento (configure TAVILY_API_KEY).' },
      { status: 503 }
    );
  }

  const wantBR = safeScope === 'br' || safeScope === 'both';
  const wantINT = safeScope === 'intl' || safeScope === 'both';
  const excludeSet = new Set(Array.isArray(exclude) ? exclude : []);
  const isLoadMore = excludeSet.size > 0;

  try {
    const queries: NewsQuery[] = [];
    const brVariant = isLoadMore ? 1 : 0;
    const intVariant = isLoadMore ? 1 : 0;

    topicList.forEach((t: string) => {
      if (wantBR) {
        queries.push({
          text: BR_QUERY_VARIANTS[brVariant % BR_QUERY_VARIANTS.length](t),
          topic: t,
          lang: 'pt',
          includeDomains: BR_NEWS_DOMAINS,
        });
        queries.push({
          text: BR_QUERY_VARIANTS[(brVariant + 1) % BR_QUERY_VARIANTS.length](t),
          topic: t,
          lang: 'pt',
          includeDomains: BR_NEWS_DOMAINS,
        });
      }
      if (wantINT) {
        queries.push({
          text: INT_QUERY_VARIANTS[intVariant % INT_QUERY_VARIANTS.length](t),
          topic: t,
          lang: 'en',
        });
      }
    });

    let pool = await searchNewsArticles(queries.slice(0, 24), 10);

    // Filter homepages and invalid language/source combinations
    pool = pool.filter((a) => !isHomepageUrl(a.url));
    pool = pool.filter((a) => a.lang !== 'pt' || isBrazilianHost(a.source));
    if (excludeSet.size) pool = pool.filter((a) => !excludeSet.has(a.url));

    // Balance BR and International in 'both' scope
    if (safeScope === 'both') {
      const br = pool.filter((a) => a.lang === 'pt');
      const intl = pool.filter((a) => a.lang !== 'pt');
      const max = Math.ceil((br.length + intl.length) * 0.6);
      const balanced = [];
      const bi = [...br],
        ii = [...intl];
      while (balanced.length < max && (bi.length || ii.length)) {
        if (bi.length) balanced.push(bi.shift()!);
        if (ii.length) balanced.push(ii.shift()!);
      }
      pool = balanced;
    }

    if (!pool.length) {
      return Response.json(
        { ok: false, error: 'Não encontramos notícias novas sobre esses temas. Tente outros tópicos ou volte em breve.' },
        { status: 502 }
      );
    }

    // Build catalog for curator
    const catalog = pool
      .slice(0, 60)
      .map(
        (a, i) =>
          `#${i} [tema: ${a.topic}] [idioma: ${a.lang}] [fonte: ${a.source}] [data: ${a.published || 'recente'}]\nTítulo: ${a.title}\nResumo bruto: ${a.content}\nURL: ${a.url}\nImagem: ${a.image || 'nenhuma'}`
      )
      .join('\n\n');

    const scopeLabel =
      safeScope === 'br'
        ? 'somente Brasil (em português)'
        : safeScope === 'intl'
          ? 'somente internacionais (em inglês)'
          : 'Brasil (português) e internacionais (inglês)';

    const system = `Você é o editor-chefe do "My News", o jornal digital personalizado da Brentor.ai.
Recebe um catálogo de matérias reais coletadas de fontes da web e monta uma edição enxuta e relevante para o leitor.

REGRAS RÍGIDAS:
1. Use EXCLUSIVAMENTE as matérias do catálogo. NUNCA invente notícias, títulos, fatos, fontes ou URLs.
2. Cada matéria DEVE referenciar o índice (#n) do catálogo. Copie a URL EXATAMENTE.
3. Selecione apenas fontes de boa reputação. Descarte: conteúdo duplicado, spam, propaganda, clickbait.
4. Escreva uma CHAMADA jornalística clara e um RESUMO de 2-3 frases fiel ao conteúdo.
5. Cubra os temas de interesse de forma equilibrada. ${isV2 ? `Escopo: ${scopeLabel}. Mantenha o idioma original de cada matéria (pt ou en).` : 'Apenas matérias em português do Brasil.'}
6. RECÊNCIA: catálogo ordenado da mais recente para a mais antiga — prefira as do topo.
7. IMPORTANTE: use matérias REAIS do catálogo. Se houver poucas, monte uma edição menor — NUNCA invente.
Responda em português do Brasil.
${context ? `\n--- CONTEXTO DO USUÁRIO ---\n${JSON.stringify(context)}\n---\n` : ''}`;

    const userMsg = `LEITOR: ${userName || 'Assinante'}
TEMAS DE INTERESSE: ${topicList.join(', ')}
ESCOPO: ${scopeLabel}

CATÁLOGO DE MATÉRIAS DISPONÍVEIS:
${catalog}

Monte a edição de hoje do My News. Inclua TODAS as matérias relevantes e distintas (mire em ${isV2 ? '10 a 16' : '8 a 12'} quando o catálogo permitir). Não seja excessivamente seletivo — matérias reais e relevantes devem entrar.

Retorne JSON:
{
  "edition_title": "manchete-resumo da edição em 1 linha",
  "lead": "1 frase editorial curta",
  "articles": [
    {
      "ref": número do índice #n do catálogo,
      "headline": "chamada jornalística",
      "summary": "resumo de 2-3 frases",
      "topic": "um dos temas de interesse",
      "source": "domínio da fonte",
      "url": "URL exata do item",
      "image": "URL da imagem ou null",
      "lang": "pt ou en",
      "featured": boolean
    }
  ]
}`;

    const raw = await askClaude(system, userMsg, isV2 ? MODEL_ADVANCED : MODEL_STANDARD, isV2 ? 7000 : 5000);
    let result = extractJSON(raw);

    // Sanitize articles
    let arts = Array.isArray(result?.articles)
      ? result.articles
          .map((a: any) => {
            const ref = pool[a.ref];
            if (ref) {
              a.url = ref.url;
              a.image = ref.image || null;
              a.source = a.source || ref.source;
              if (!a.lang) a.lang = ref.lang;
              a.published = ref.published || null;
            }
            return a;
          })
          .filter((a: any) => a.url && /^https?:\/\//.test(a.url))
      : [];

    // Supplement with real articles if too few
    function isRelevant(article: any, topic: string): boolean {
      if (!topic) return true;
      const words = topic
        .toLowerCase()
        .replace(/[&\/\-]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length > 3);
      if (!words.length) return true;
      const text = (article.title + ' ' + article.content).toLowerCase();
      return words.some((w) => text.includes(w));
    }

    const target = isV2 ? 12 : 9;
    const have = new Set(arts.map((a: any) => a.url));
    for (const a of pool) {
      if (arts.length >= target) break;
      if (have.has(a.url)) continue;
      if (!isRelevant(a, a.topic)) continue;
      have.add(a.url);
      arts.push({
        headline: a.title,
        summary: (a.content || '').slice(0, 240),
        topic: a.topic,
        source: a.source,
        url: a.url,
        image: a.image || null,
        lang: a.lang,
        featured: false,
        published: a.published || null,
      });
    }
    if (arts.length && !arts.some((a: any) => a.featured)) {
      arts.slice(0, 2).forEach((a: any) => (a.featured = true));
    }

    result = {
      edition_title:
        result?.edition_title && !/indispon|não foi poss|sem matéria/i.test(result.edition_title)
          ? result.edition_title
          : 'As principais notícias de hoje, selecionadas para você',
      lead:
        result?.lead && !/não foi poss|indispon/i.test(result.lead)
          ? result.lead
          : null,
      articles: arts,
    };

    // Enrich images
    if (Array.isArray(result?.articles)) {
      await Promise.allSettled(
        result.articles.map(async (a: any) => {
          const og = await fetchOgImage(a.url);
          a.image = og || null;
        })
      );

      const usedImages = new Set();
      result.articles.forEach((a: any) => {
        if (a.image) {
          if (usedImages.has(a.image)) a.image = null;
          else usedImages.add(a.image);
        }
      });
    }

    return Response.json({
      ok: true,
      result,
      version,
      scope: safeScope,
      count: (result?.articles || []).length,
    });
  } catch (e: any) {
    console.error('[mynews]', e.message);
    return Response.json({ ok: false, error: e.message }, { status: 500 });
  }
}
