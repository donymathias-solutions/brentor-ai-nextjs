import { checkAnthropicHealth, checkTavilyHealth, apiHealth } from '@/lib/health';

export async function POST() {
  try {
    await Promise.all([checkAnthropicHealth(), checkTavilyHealth()]);
    return Response.json({ ok: true, apiHealth });
  } catch (e: any) {
    return Response.json(
      { ok: false, error: e.message, apiHealth },
      { status: 500 }
    );
  }
}
