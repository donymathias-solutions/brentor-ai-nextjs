/**
 * Funções auxiliares para agregação de notícias (My News)
 */

import { searchWeb, fetchOgImage } from './api-helpers';

export interface NewsArticle {
  title: string;
  content: string;
  url: string;
  source: string;
  image: string | null;
  topic: string;
  lang: 'pt' | 'en';
  published: string | null;
}

export interface NewsQuery {
  text: string;
  topic: string;
  lang: 'pt' | 'en';
  includeDomains?: string[];
}

/**
 * Busca estruturada de notícias com detalhe por artigo
 */
export async function searchNewsArticles(
  queries: NewsQuery[],
  maxResults: number = 6,
  days: number = 4
): Promise<NewsArticle[]> {
  if (!process.env.TAVILY_API_KEY) return [];

  const out: NewsArticle[] = [];
  const fetches = await Promise.allSettled(
    queries.map(async (q) => {
      const body: any = {
        api_key: process.env.TAVILY_API_KEY,
        query: q.text,
        max_results: maxResults,
        search_depth: 'advanced',
        topic: 'news',
        days,
        include_answer: false,
        include_raw_content: false,
        include_images: false,
      };
      if (q.includeDomains?.length) {
        body.include_domains = q.includeDomains;
      }

      const res = await fetch('https://api.tavily.com/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      return { meta: q, data };
    })
  );

  const seen = new Set<string>();
  fetches.forEach((r) => {
    if (r.status !== 'fulfilled' || !r.value.data) return;

    const meta = r.value.meta;
    (r.value.data.results || []).forEach((item: any) => {
      if (!item.url || seen.has(item.url)) return;
      if (isVideoUrl(item.url)) return;

      const rawContent = item.content || '';
      if (/^search\s+latest/i.test(rawContent) || (rawContent.match(/\s\+\s/g) || []).length > 5)
        return;

      seen.add(item.url);
      let host = '';
      try {
        host = new URL(item.url).hostname.replace(/^www\./, '');
      } catch {}

      out.push({
        title: item.title || '',
        content: rawContent.slice(0, 700),
        url: item.url,
        source: host,
        image: null,
        topic: meta.topic,
        lang: meta.lang,
        published: item.published_date || null,
      });
    });
  });

  // Order by publication date (newest first)
  out.sort((a, b) => {
    const ta = a.published ? Date.parse(a.published) : 0;
    const tb = b.published ? Date.parse(b.published) : 0;
    return tb - ta;
  });

  return out;
}

/**
 * Detect if URL is a video (not readable)
 */
export function isVideoUrl(url: string): boolean {
  return (
    /\/(video|videos|watch|player)\//i.test(url) ||
    /\.(mp4|webm|m3u8|mov)(\?|$)/i.test(url)
  );
}

/**
 * Detect if URL is a homepage (root path)
 */
export function isHomepageUrl(url: string): boolean {
  try {
    const path = new URL(url).pathname.replace(/\/$/, '');
    return !path;
  } catch {
    return false;
  }
}

/**
 * Detect if host is Brazilian media
 */
export function isBrazilianHost(host: string): boolean {
  host = (host || '').toLowerCase();
  if (/\.br$/.test(host)) return true;

  const brands = [
    'globo.com', 'uol.com', 'folha', 'estadao', 'exame.com', 'infomoney',
    'metropoles', 'terra.com', 'r7.com', 'band.', 'veja.', 'cnnbrasil',
    'poder360', 'gazetadopovo', 'brasil247', 'cartacapital', 'agenciabrasil',
    'valor.', 'oglobo', 'abril.com', 'correiobraziliense', 'otempo', 'gauchazh',
    'nsctotal', 'moneytimes', 'seudinheiro', 'canaltech', 'tecmundo',
    'olhardigital', 'agazeta', 'jovempan', 'recordtv', 'ig.com', 'em.com',
    'revistaoeste', 'antagonista', 'intercept', 'aosfatos', 'ebc.com',
    'migalhas', 'jota.info', 'conjur', 'neofeed', 'startupi',
  ];

  return brands.some((t) => host.includes(t));
}
