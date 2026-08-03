import { askClaude } from '@/lib/api-helpers';
import { extractJSON } from '@/lib/utils';
import { PROMPTS } from '@/lib/prompts';

const MODEL_FAST = process.env.MODEL_FAST || 'claude-haiku-4-5-20251001';

export async function POST(req: Request) {
  const body = await req.json();
  const { topic, context } = body;

  if (!topic) {
    return Response.json(
      { ok: false, error: 'Tema obrigatório' },
      { status: 400 }
    );
  }

  const contextBlock = context
    ? `\n--- CONTEXTO DO USUÁRIO ---\n${JSON.stringify(context)}\n---\n`
    : '';

  const system = PROMPTS.solve(contextBlock);

  try {
    const raw = await askClaude(
      system,
      `Dê direcionamento estratégico para resolver/abordar: "${topic}"

Retorne JSON:
{
  "diagnosis": "qual é realmente o problema (separar sintomas de raízes) — 1-2 frases",
  "solutions": [
    {"option": "caminho viável 1", "tradeoffs": "vantagens/desvantagens", "timeline": "prazo estimado"}
  ],
  "implementation": ["passo prático 1", "passo 2", "passo 3"],
  "risks": ["risco 1", "risco 2"],
  "success_metrics": ["como saber se funcionou 1", "métrica 2"],
  "tips": ["dica 1", "dica 2"]
}`,
      MODEL_FAST,
      1500,
      { effort: 'low' }
    );

    const result = extractJSON(raw);
    return Response.json({ ok: true, ...result });
  } catch (e: any) {
    console.error('[solve]', e.message);
    return Response.json(
      { ok: false, error: e.message },
      { status: 500 }
    );
  }
}
