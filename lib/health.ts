/**
 * Verificação de saúde das APIs externas
 * Monitora Anthropic e Tavily
 */

import { askClaude } from './api-helpers';
import { isAuthOrCreditError } from './utils';

export interface ApiHealthStatus {
  ok: boolean | null;
  lastError: string | null;
  lastCheckedAt: string | null;
}

export interface ApiHealth {
  anthropic: ApiHealthStatus;
  tavily: ApiHealthStatus;
}

const hasTavily = !!process.env.TAVILY_API_KEY;

export const apiHealth: ApiHealth = {
  anthropic: { ok: null, lastError: null, lastCheckedAt: null },
  tavily: {
    ok: hasTavily ? null : false,
    lastError: hasTavily ? null : 'TAVILY_API_KEY não configurada',
    lastCheckedAt: null,
  },
};

/**
 * Verifica saúde da Anthropic (Claude API)
 */
export async function checkAnthropicHealth(): Promise<void> {
  try {
    await askClaude(
      '',
      'oi',
      process.env.MODEL_FAST || 'claude-haiku-4-5-20251001',
      5
    );

    if (apiHealth.anthropic.ok === false) {
      console.log('✅ [Brentor] Anthropic voltou a funcionar normalmente.');
    }

    apiHealth.anthropic = {
      ok: true,
      lastError: null,
      lastCheckedAt: new Date().toISOString(),
    };
  } catch (e: any) {
    apiHealth.anthropic = {
      ok: false,
      lastError: e.message,
      lastCheckedAt: new Date().toISOString(),
    };

    if (isAuthOrCreditError(e)) {
      console.error(
        '\n🚨🚨🚨 [BRENTOR-ALERT] Problema com Anthropic — ferramentas vão falhar 🚨🚨🚨'
      );
      console.error(
        `   Erro: ${e.message}`
      );
      console.error(
        '   Verifique o saldo em https://console.anthropic.com/settings/billing\n'
      );
    }
  }
}

/**
 * Verifica saúde da Tavily (Web Search API)
 */
export async function checkTavilyHealth(): Promise<void> {
  if (!hasTavily) return;

  try {
    const res = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: process.env.TAVILY_API_KEY,
        query: 'teste',
        max_results: 1,
      }),
    });

    if (!res.ok)
      throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);

    if (apiHealth.tavily.ok === false) {
      console.log('✅ [Brentor] Tavily voltou a funcionar normalmente.');
    }

    apiHealth.tavily = {
      ok: true,
      lastError: null,
      lastCheckedAt: new Date().toISOString(),
    };
  } catch (e: any) {
    apiHealth.tavily = {
      ok: false,
      lastError: e.message,
      lastCheckedAt: new Date().toISOString(),
    };

    console.error(
      '\n🚨🚨🚨 [BRENTOR-ALERT] Problema com Tavily — buscas web vão falhar 🚨🚨🚨'
    );
    console.error(`   Erro: ${e.message}`);
    console.error(
      '   Verifique o saldo em https://app.tavily.com/\n'
    );
  }
}

/**
 * Inicia verificações de saúde periódicas
 * Chama uma vez na inicialização e depois a cada 6 horas
 */
export function startHealthChecks(): void {
  Promise.all([checkAnthropicHealth(), checkTavilyHealth()]).then(() => {
    const a = apiHealth.anthropic.ok;
    const t = apiHealth.tavily.ok;
    console.log(
      `🔑 [Brentor] Checagem de chaves na subida — Anthropic: ${
        a ? '✅ ok' : '❌ PROBLEMA'
      } · Tavily: ${t ? '✅ ok' : hasTavily ? '❌ PROBLEMA' : '⚪ não configurada'}`
    );
  });

  // Revalida a cada 6h
  setInterval(checkAnthropicHealth, 6 * 60 * 60 * 1000);
  setInterval(checkTavilyHealth, 6 * 60 * 60 * 1000);
}
