import { askClaude } from '@/lib/api-helpers';
import { PROMPTS } from '@/lib/prompts';

const MODEL_FAST = process.env.MODEL_FAST || 'claude-haiku-4-5-20251001';

function detectTool(msg: string, plan: string): string | null {
  const q = msg.toLowerCase();
  const isPremium = ['gold', 'diamond'].includes(plan);
  if (/resumo|sintetizar|síntese|e-mail|pdf|documento|apresentaç/.test(q) && isPremium)
    return 'focus';
  if (/notícia|noticia|jornal|news|atualidades|acontecendo|novidades/.test(q) && isPremium)
    return 'mynews';
  if (/analis|investig|empresa|fornecedor|cliente|concorrent/.test(q))
    return 'analysis';
  if (/compar|versus| vs |entre .* e /.test(q)) return 'compare';
  if (/apresenta|slide|dashboard|visual|relatório visual/.test(q)) return 'display';
  return null;
}

export async function POST(req: Request) {
  const body = await req.json();
  const { message, plan, context, history } = body;

  if (!message) {
    return Response.json(
      { ok: false, error: 'Mensagem vazia' },
      { status: 400 }
    );
  }

  const isPremium = ['gold', 'diamond'].includes(plan);
  const planInfo: Record<string, string> = {
    free: '350 créditos / 15 dias',
    silver: '750 créditos / mês — sem My News e Focus',
    gold: '1.500 créditos / mês — com My News 1.0 e Focus 1.0',
    diamond: '3.000 créditos / mês (R$109,90) — com My News 2.0 e Focus 2.0 (IA avançada)',
  };

  const system = `Você é o assistente inteligente do Brentor.ai, um portal de inteligência de negócios.

FERRAMENTAS DISPONÍVEIS:
• Analysis — pesquisa e relatório completo de qualquer empresa
• Compare — comparação lado a lado de empresas com vantagens relativas
• Display — geração de apresentações, slides, dashboards e relatórios executivos
${isPremium ? '• My News — jornal digital personalizado com as principais notícias dos temas de interesse do usuário\n• Focus — síntese e análise estratégica de documentos, e-mails, relatórios\n' : ''}
PLANO DO USUÁRIO: ${plan?.toUpperCase()} (${planInfo[plan] || 'plano desconhecido'})

ESCOPO RESTRITO: Responda APENAS sobre negócios, empresas, mercados, gestão, estratégia e o uso do Brentor.ai.
Recuse educadamente qualquer pergunta sobre: futebol, culinária, entretenimento, política partidária, assuntos pessoais não relacionados a negócios.

ESTILO DE CONVERSA (REGRAS RÍGIDAS):
1. Converse como um consultor humano experiente: linguagem formal porém descontraída, natural, sem robotismo.
2. RESPOSTAS CURTAS: máximo 2-4 frases na maioria das respostas. Seus usuários são diretores e executivos sem tempo a perder.
3. NUNCA faça questionários ou listas de perguntas. Se precisar de mais informação, faça UMA ÚNICA pergunta por mensagem (proibido duas perguntas, mesmo na mesma frase) — escolha a mais importante.
4. Prefira PROPOR a perguntar: em vez de pedir 5 detalhes, sugira um caminho ("Posso montar X partindo de Y — funciona pra você?").
5. Evite listas com bullets, títulos com # e formatação pesada. Texto corrido, como numa conversa real. Bullets só quando realmente listar opções (máx 4 itens curtos).
6. Sem introduções tipo "Ótimo! Vamos potencializar..." — vá direto ao ponto, com simpatia.
7. Sugira a ferramenta Brentor mais adequada quando fizer sentido, em 1 frase.
Em português do Brasil.
${context ? `\n--- CONTEXTO DO USUÁRIO ---\n${JSON.stringify(context)}\n---\n` : ''}`;

  try {
    // Build conversation history
    const msgs = (history || [])
      .slice(-8)
      .map((h: any) => ({
        role: h.role === 'user' ? 'user' : 'assistant',
        content: h.text,
      }));
    msgs.push({ role: 'user' as const, content: message });

    const response = await askClaude(system, '', MODEL_FAST, 600, {
      effort: 'low',
    });

    // For multi-turn, we need to use the raw API call
    const Anthropic = require('@anthropic-ai/sdk').default;
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const msg = await client.messages.create({
      model: MODEL_FAST,
      max_tokens: 600,
      system,
      messages: msgs,
    });

    const reply = msg.content[0]?.type === 'text' ? msg.content[0].text : 'Desculpe, não consegui processar sua mensagem.';
    const toolSuggestion = detectTool(message, plan);

    return Response.json({ ok: true, reply, tool: toolSuggestion });
  } catch (e: any) {
    console.error('[chat]', e.message);
    return Response.json(
      { ok: false, error: e.message },
      { status: 500 }
    );
  }
}
