import { apiHealth } from '@/lib/health';

const M = {
  fast: process.env.MODEL_FAST || 'claude-haiku-4-5-20251001',
  standard: process.env.MODEL_STANDARD || 'claude-sonnet-4-6',
  advanced: process.env.MODEL_ADVANCED || 'claude-sonnet-4-6',
};

export async function GET() {
  return Response.json({
    ok: true,
    ai: true,
    tavily: !!process.env.TAVILY_API_KEY,
    models: M,
    version: '1.0',
    apiHealth,
  });
}
