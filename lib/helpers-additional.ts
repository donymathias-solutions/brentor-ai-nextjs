/**
 * Funções auxiliares adicionais para Brentor.ai
 * Complementa api-helpers.ts
 */

import { askClaude } from './api-helpers';
import { extractJSON, applyReviewPatch } from './utils';

const MODEL_FAST = process.env.MODEL_FAST || 'claude-haiku-4-5-20251001';

/**
 * Consulta cadastro oficial de CNPJ via BrasilAPI
 */
export async function fetchCNPJ(cnpj: string): Promise<string | null> {
  const digits = (cnpj || '').replace(/\D/g, '');
  if (digits.length !== 14) return null;

  try {
    const res = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${digits}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;

    const d: any = await res.json();
    const socios = (d.qsa || [])
      .map((s: any) => `${s.nome_socio} (${s.qualificacao_socio})`)
      .join('; ');

    return [
      `[CADASTRO OFICIAL — Receita Federal via BrasilAPI]`,
      `Razão Social: ${d.razao_social || 'N/A'}`,
      `Nome Fantasia: ${d.nome_fantasia || 'N/A'}`,
      `CNPJ: ${d.cnpj || digits}`,
      `Situação Cadastral: ${d.descricao_situacao_cadastral || 'N/A'} (desde ${d.data_situacao_cadastral || 'N/A'})`,
      `Data de Abertura: ${d.data_inicio_atividade || 'N/A'}`,
      `Natureza Jurídica: ${d.natureza_juridica || 'N/A'}`,
      `Porte: ${d.porte || 'N/A'}`,
      `Capital Social: R$ ${Number(d.capital_social || 0).toLocaleString('pt-BR')}`,
      `Atividade Principal (CNAE): ${d.cnae_fiscal_descricao || 'N/A'}`,
      `Endereço: ${[d.logradouro, d.numero, d.bairro, d.municipio, d.uf, d.cep]
        .filter(Boolean)
        .join(', ')}`,
      `Telefone: ${d.ddd_telefone_1 || 'N/A'}`,
      `Email: ${d.email || 'N/A'}`,
      socios ? `Quadro Societário (QSA): ${socios}` : '',
      `Fonte: https://brasilapi.com.br/api/cnpj/v1/${digits}`,
    ]
      .filter(Boolean)
      .join('\n');
  } catch {
    return null;
  }
}

/**
 * Extrai conteúdo de uma URL (para Focus)
 */
export async function fetchUrl(url: string): Promise<{
  url: string;
  text: string;
  title: string;
  error?: string;
}> {
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Brentor.ai/1.0 (business intelligence bot)',
      },
      signal: AbortSignal.timeout(8000),
    });
    const html = await res.text();

    // Simples HTML parsing sem dependência extra
    const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i);
    const title = titleMatch ? titleMatch[1].trim() : '';

    // Remove scripts/styles e extrai texto do body
    const cleaned = html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<nav[^>]*>[\s\S]*?<\/nav>/gi, '')
      .replace(/<footer[^>]*>[\s\S]*?<\/footer>/gi, '')
      .replace(/<header[^>]*>[\s\S]*?<\/header>/gi, '')
      .replace(/<aside[^>]*>[\s\S]*?<\/aside>/gi, '');

    const text = cleaned
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 8000);

    return { url, text, title };
  } catch (e: any) {
    return { url, text: '', title: '', error: e.message };
  }
}

/**
 * Agente revisor (enxuto): confere resultado e retorna patch compacto
 * Nunca adiciona informação nova. Em caso de falha, devolve o original intacto.
 */
export async function reviewResult(
  result: any,
  requestDesc: string,
  maxTokens: number = 1200
): Promise<any> {
  if (!result || result.error) return result;

  try {
    const raw = await askClaude(
      `Você é o agente revisor de qualidade da Brentor.ai. Outro agente gerou um JSON para entrega ao usuário. NÃO reescreva o conteúdo — apenas APONTE problemas.

Identifique somente o que for CLARAMENTE problemático:
1. Campos com conteúdo fora do escopo da solicitação, alucinações, placeholders ("Métrica A", "item 1", "exemplo", "lorem ipsum") ou instruções internas vazadas → anular.
2. Itens de listas genéricos/placeholder/irrelevantes → remover.
Seja CONSERVADOR: na dúvida, NÃO marque. Conteúdo plausível e específico deve ser mantido.

Responda SOMENTE com um JSON compacto, sem comentários:
{
  "null_fields": ["caminho.do.campo", ...],
  "drop_items": [ { "path": "caminho.da.lista", "contains": ["trecho do item ruim", ...] } ]
}
Use ponto para aninhamento (ex: "reputation.highlights"). Se estiver tudo certo, devolva {"null_fields":[],"drop_items":[]}.`,
      `SOLICITAÇÃO ORIGINAL DO USUÁRIO: ${requestDesc}\n\nJSON A REVISAR:\n${JSON.stringify(result)}`,
      MODEL_FAST,
      maxTokens
    );

    const patch = extractJSON(raw);
    if (patch && !patch.error && typeof patch === 'object') {
      applyReviewPatch(result, patch);
      result._reviewed = true;
    }
  } catch (e: any) {
    console.error('[review]', e.message);
  }

  return result;
}
