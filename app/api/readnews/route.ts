import { fetchUrl } from '@/lib/helpers-additional';

export async function POST(req: Request) {
  const body = await req.json();
  const { url } = body;

  if (!url || !/^https?:\/\//.test(url)) {
    return Response.json(
      { ok: false, error: 'URL inválida' },
      { status: 400 }
    );
  }

  try {
    const { title, text, error } = await fetchUrl(url);
    if (error || !text) {
      return Response.json({
        ok: true,
        title: '',
        text: '',
        partial: true,
      });
    }
    return Response.json({
      ok: true,
      title,
      text,
      partial: false,
    });
  } catch (e: any) {
    console.error('[readnews]', e.message);
    return Response.json(
      { ok: false, error: e.message },
      { status: 500 }
    );
  }
}
