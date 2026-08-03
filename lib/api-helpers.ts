import Anthropic from '@anthropic-ai/sdk';
import * as mammoth from 'mammoth';
import path from 'path';

let pdfParse: any;
try {
  pdfParse = require('pdf-parse');
} catch {
  pdfParse = undefined;
}

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const BRAND_GUARD = `

REGRA DE MARCA (OBRIGATÓRIA): Você é o motor do Brentor. NUNCA mencione nomes de ferramentas, APIs, modelos de IA, mecanismos de busca ou provedores de tecnologia usados internamente (ex.: Tavily, Claude, Anthropic, OpenAI, GPT). Não use rótulos como "Resumo Tavily", "segundo o Claude", "fonte: Tavily" ou similares. Refira-se a qualquer dado obtido apenas como "pesquisa Brentor", "pesquisa web", "fontes consultadas" ou "análise Brentor". Para o usuário, tudo é Brentor.`;

export interface SearchWebOptions {
  maxQueries?: number;
  depth?: 'basic' | 'advanced';
  includeImages?: boolean;
}

/**
 * Buscar na web usando Tavily API
 * Suporta múltiplas queries em paralelo com deduplicação
 */
export async function searchWeb(
  queries: string[],
  maxResults: number = 6,
  options: SearchWebOptions = {}
): Promise<string[] & { images?: string[] }> {
  const hasTavily = !!process.env.TAVILY_API_KEY;

  if (!hasTavily) {
    const empty: any = [];
    empty.images = [];
    return empty;
  }

  const results: string[] = [];
  const images: string[] = [];
  const maxQueries = Math.min(queries.length, options.maxQueries || 8);
  const seen = new Set<string>();
  const seenImg = new Set<string>();

  const fetches = await Promise.allSettled(
    queries.slice(0, maxQueries).map(async (q) => {
      const res = await fetch('https://api.tavily.com/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          api_key: process.env.TAVILY_API_KEY,
          query: q,
          max_results: maxResults,
          search_depth: options.depth === 'advanced' ? 'advanced' : 'basic',
          include_answer: true,
          include_raw_content: false,
          include_images: !!options.includeImages,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
  );

  fetches.forEach((r) => {
    if (r.status === 'fulfilled' && r.value.results) {
      r.value.results.forEach((item: any) => {
        if (!seen.has(item.url)) {
          seen.add(item.url);
          results.push(`[${item.title}]\n${item.content}\nFonte: ${item.url}`);
        }
      });
      if (r.value.answer) {
        results.unshift(`[Resumo da pesquisa web]\n${r.value.answer}`);
      }
      (r.value.images || []).forEach((img: any) => {
        const url = typeof img === 'string' ? img : img.url;
        if (url && !seenImg.has(url)) {
          seenImg.add(url);
          images.push(url);
        }
      });
    }
  });

  (results as any).images = images;
  return results as any;
}

/**
 * Extrair texto de arquivo (PDF, DOCX, TXT, CSV, JSON, XML, MD)
 */
export async function extractFileText(
  buffer: Buffer,
  mimetype: string,
  originalname: string
): Promise<string> {
  const ext = path.extname(originalname).toLowerCase();

  try {
    if (['.txt', '.csv', '.json', '.md', '.xml'].includes(ext)) {
      return buffer.toString('utf-8').slice(0, 30000);
    }

    if (ext === '.pdf') {
      if (!pdfParse) return `[PDF: ${originalname} — pdf-parse não disponível]`;
      const data = await pdfParse(buffer);
      return data.text.slice(0, 30000);
    }

    if (['.doc', '.docx'].includes(ext)) {
      const result = await mammoth.extractRawText({ buffer });
      return result.value.slice(0, 30000);
    }

    if (['.png', '.jpg', '.jpeg', '.gif', '.webp'].includes(ext)) {
      return `[IMAGEM: ${originalname}]`;
    }

    return `[Formato ${ext} não suportado para extração de texto]`;
  } catch (e: any) {
    return `[Erro ao ler ${originalname}: ${e.message}]`;
  }
}

/**
 * Buscar og:image e twitter:image de uma URL
 */
export async function fetchOgImage(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; Brentor.ai/1.0; +https://brentor.ai)',
      },
      signal: AbortSignal.timeout(6000),
    });
    const html = (await res.text()).slice(0, 120000);

    const pick = (re: RegExp) => {
      const m = html.match(re);
      return m && m[1];
    };

    let img =
      pick(
        /<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)["']/i
      ) ||
      pick(
        /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i
      ) ||
      pick(
        /<meta[^>]+name=["']twitter:image(?::src)?["'][^>]+content=["']([^"']+)["']/i
      ) ||
      pick(/<meta[^>]+itemprop=["']image["'][^>]+content=["']([^"']+)["']/i) ||
      pick(/<link[^>]+rel=["']image_src["'][^>]+href=["']([^"']+)["']/i);

    if (!img) return null;

    img = img.trim().replace(/&amp;/g, '&');
    if (img.startsWith('//')) img = 'https:' + img;
    else if (img.startsWith('/')) {
      try {
        img = new URL(url).origin + img;
      } catch {}
    }

    return /^https?:\/\//.test(img) ? img : null;
  } catch {
    return null;
  }
}

/**
 * Chamar Claude API com tratamento de erro e brand guard
 */
export async function askClaude(
  system: string,
  userMessage: string,
  model: string,
  maxTokens: number = 4096,
  options: { effort?: 'low' | 'medium' | 'high' } = {}
): Promise<string> {
  try {
    const body: any = {
      model,
      max_tokens: maxTokens,
      system: (system || '') + BRAND_GUARD,
      messages: [{ role: 'user', content: userMessage }],
    };

    // Adicionar output_config apenas para Sonnet/Opus
    if (/sonnet|opus/i.test(model)) {
      body.output_config = { effort: options.effort || 'medium' };
    }

    const msg = await anthropic.messages.create(body as any);
    return msg.content[0]?.type === 'text' ? msg.content[0].text : '';
  } catch (e: any) {
    throw new Error(`Claude API error: ${e.message}`);
  }
}

/**
 * Construir contexto empresarial formatado para prompts
 */
export function buildContextPrompt(context: any): string {
  if (!context || !context.filled) return '';

  const lines: string[] = [];
  if (context.companyName)
    lines.push(`Empresa do usuário: ${context.companyName}`);
  if (context.sector) lines.push(`Setor: ${context.sector}`);
  if (context.size) lines.push(`Porte: ${context.size}`);
  if (context.region) lines.push(`Região: ${context.region}`);
  if (context.role) lines.push(`Cargo: ${context.role}`);
  if (context.area) lines.push(`Área: ${context.area}`);
  if (context.challenges) lines.push(`Desafios atuais: ${context.challenges}`);
  if (context.differentials)
    lines.push(`Diferenciais: ${context.differentials}`);

  return lines.length
    ? '\n--- CONTEXTO DO USUÁRIO ---\n' + lines.join('\n') + '\n---\n'
    : '';
}
