/**
 * Utilitários para processamento de respostas Claude
 */

/**
 * Tenta reparar um JSON truncado (resposta cortada por limite de tokens):
 * fecha strings/colchetes/chaves em aberto e remove vírgula/dois-pontos finais.
 */
export function repairTruncatedJSON(s: string): any {
  const start = s.indexOf('{');
  if (start < 0) return null;

  s = s.slice(start);

  const direct = (str: string) => {
    try {
      return JSON.parse(str);
    } catch {
      return undefined;
    }
  };

  let d = direct(s);
  if (d !== undefined) return d;

  // varre rastreando string/escape e profundidade; marca último ponto "fechável"
  let inStr = false,
    esc = false,
    lastGood = -1;
  const stack: string[] = [];

  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') {
        inStr = false;
        lastGood = i + 1;
      }
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === '{' || ch === '[') stack.push(ch === '{' ? '}' : ']');
    else if (ch === '}' || ch === ']') {
      stack.pop();
      lastGood = i + 1;
    } else if (ch === ',') lastGood = i; // corta ANTES da vírgula pendente
    else if (/[\d.eE+\-]/.test(ch) || /[a-z]/.test(ch)) lastGood = i + 1; // primitivo
  }

  let body = s
    .slice(0, lastGood > 0 ? lastGood : s.length)
    .replace(/[\s,:]+$/, '');

  // recalcula fechamentos pendentes a partir do corpo final
  const closers: string[] = [];
  inStr = false;
  esc = false;

  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === '{') closers.push('}');
    else if (ch === '[') closers.push(']');
    else if (ch === '}' || ch === ']') closers.pop();
  }

  if (inStr) body += '"';

  // se terminar logo após uma chave sem valor (ou "chave":), remove a chave pendente
  body = body.replace(/,?\s*"(?:[^"\\]|\\.)*"\s*:?\s*$/, '');

  for (let i = closers.length - 1; i >= 0; i--) body += closers[i];

  const repaired = direct(body);
  if (repaired !== undefined) {
    (repaired as any)._truncated = true;
    return repaired;
  }

  return null;
}

/**
 * Extrai JSON de uma resposta Claude (tolerante a markdown e truncamento)
 */
export function extractJSON(text: string): any {
  const match =
    text.match(/```(?:json)?\s*([\s\S]*?)\s*```/) ||
    text.match(/(\{[\s\S]*\})/);

  if (match) {
    try {
      return JSON.parse(match[1]);
    } catch {
      /* tenta parse direto / reparo */
    }
  }

  try {
    return JSON.parse(text);
  } catch {
    /* tenta reparo abaixo */
  }

  const repaired = repairTruncatedJSON((match && match[1]) || text);
  if (repaired) return repaired;

  return {
    error: 'Formato de resposta inesperado',
    raw: text.slice(0, 300),
  };
}

/**
 * Aplica um patch de revisão (anular campos / remover itens de listas)
 */
export function applyReviewPatch(obj: any, patch: any): void {
  const getPath = (root: any, path: string): any => {
    let cur = root;
    for (const p of String(path).split('.')) {
      if (cur == null) return undefined;
      cur = cur[p];
    }
    return cur;
  };

  const setPath = (root: any, path: string, val: any): void => {
    const parts = String(path).split('.');
    let cur = root;
    for (let i = 0; i < parts.length - 1; i++) {
      if (cur == null) return;
      cur = cur[parts[i]];
    }
    if (cur && typeof cur === 'object' && parts[parts.length - 1] in cur) {
      cur[parts[parts.length - 1]] = val;
    }
  };

  (patch.null_fields || []).forEach((p: string) => {
    if (typeof p === 'string') setPath(obj, p, null);
  });

  (patch.drop_items || []).forEach((d: any) => {
    if (!d || !d.path) return;
    const arr = getPath(obj, d.path);
    if (!Array.isArray(arr)) return;
    const bad = (d.contains || [])
      .map((s: any) => String(s || '').toLowerCase())
      .filter(Boolean);
    if (!bad.length) return;
    const filtered = arr.filter((item) => {
      const s = (typeof item === 'string' ? item : JSON.stringify(item)).toLowerCase();
      return !bad.some((b: string) => s.includes(b));
    });
    setPath(obj, d.path, filtered);
  });
}

/**
 * Detecta se um erro é de autenticação ou créditos esgotados
 */
export function isAuthOrCreditError(e: any): boolean {
  const status = e?.status || e?.response?.status;
  const msg = (e?.message || '').toLowerCase();
  return (
    status === 401 ||
    status === 403 ||
    status === 429 ||
    msg.includes('credit balance') ||
    msg.includes('invalid api key') ||
    msg.includes('authentication') ||
    msg.includes('insufficient')
  );
}

/**
 * Detecta se uma URL é de vídeo (não editável)
 */
export function isVideoUrl(url: string): boolean {
  return (
    /\/(video|videos|watch|player)\//i.test(url) ||
    /\.(mp4|webm|m3u8|mov)(\?|$)/i.test(url)
  );
}

/**
 * Detecta se uma URL é a página inicial de um domínio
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
 * Extrai CNPJ de um texto livre
 */
export function findCNPJ(...texts: any[]): string | null {
  for (const t of texts) {
    const m = (t || '').match(/\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}/);
    if (m) return m[0];
  }
  return null;
}

/**
 * Detecta se um host é de um veículo brasileiro
 */
export function isBrazilianHost(host: string): boolean {
  host = (host || '').toLowerCase();
  if (/\.br$/.test(host)) return true;

  const brands = [
    'globo.com',
    'uol.com',
    'folha',
    'estadao',
    'exame.com',
    'infomoney',
    'metropoles',
    'terra.com',
    'r7.com',
    'band.',
    'veja.',
    'cnnbrasil',
    'poder360',
    'gazetadopovo',
    'brasil247',
    'cartacapital',
    'agenciabrasil',
    'valor.',
    'oglobo',
    'abril.com',
    'correiobraziliense',
    'otempo',
    'gauchazh',
    'nsctotal',
    'moneytimes',
    'seudinheiro',
    'canaltech',
    'tecmundo',
    'olhardigital',
    'agazeta',
    'jovempan',
    'recordtv',
    'ig.com',
    'em.com',
    'revistaoeste',
    'antagonista',
    'intercept',
    'aosfatos',
    'ebc.com',
    'migalhas',
    'jota.info',
    'conjur',
    'neofeed',
    'startupi',
  ];

  return brands.some((t) => host.includes(t));
}
