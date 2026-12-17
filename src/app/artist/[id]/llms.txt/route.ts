import { musicNerdApiUrl } from '@/lib/musicNerdApi/musicNerdApiUrl';

export const dynamic = "force-dynamic";

/** The artist's Lore document, as MusicNerdAPI serves it, at the address
 *  crawlers already know. Never cached: a claim or a source can be made
 *  private at any time. A failure is a 503, so a crawler comes back. */
export async function GET(
    _req: Request,
    { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
    const { id } = await params;
    const headers = { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store" };
    try {
        const response = await fetch(musicNerdApiUrl(`/api/artist/${encodeURIComponent(id)}/llms.txt`), {
            credentials: 'omit', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15_000),
        });
        if (response.status === 404) return new Response("Not found\n", { status: 404, headers });
        if (!response.ok) throw new Error(`MusicNerdAPI answered ${response.status}`);
        return new Response(await response.text(), {
            headers: { ...headers, "Content-Type": "text/markdown; charset=utf-8", "X-Robots-Tag": "index, follow" },
        });
    } catch (e) {
        console.error("[artist/llms.txt] Error:", e);
        return new Response("Temporarily unavailable\n", { status: 503, headers });
    }
}
