import { getAccessToken } from '@privy-io/react-auth';
import { musicNerdApiUrl } from '@/lib/musicNerdApi/musicNerdApiUrl';

export type SearchArtistSourcesResult = { success: boolean; count?: number; error?: string };
type SearchState = { phase?: string; count?: number; error?: string };

const LIVE = new Set(['pending', 'running']);
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** One scheduler slice for this artist's source search; a failure only means the next poll waits. */
async function advanceSourceSearch(artistId: string) {
  await fetch(musicNerdApiUrl('/api/research/advance'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ artistId, kinds: ['source_search'] }),
  }).catch(() => undefined);
}

/**
 * The editor's "Search web for sources": queue the artist's source search on
 * MusicNerdAPI with the caller's Privy token, move it with the research
 * scheduler, and poll until it finishes. Found sources land in pending review.
 *
 * @param artistId - The artist.
 * @param options - Request key (a retry reuses it), poll interval and how long to wait.
 * @returns How many sources it added, or why it didn't finish.
 */
export async function searchArtistSources(
  artistId: string,
  { requestId = crypto.randomUUID(), pollMs = 2000, timeoutMs = 240_000 } = {},
): Promise<SearchArtistSourcesResult> {
  try {
    const token = await getAccessToken();
    if (!token) return { success: false, error: 'Please sign in again.' };
    const url = musicNerdApiUrl(`/api/artist/${artistId}/research/source-search`);
    const init = { credentials: 'omit', redirect: 'error', cache: 'no-store' } as const;
    const started = await fetch(url, {
      ...init,
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestId }),
    });
    let state: SearchState = await started.json().catch(() => ({}));
    if (!started.ok) return { success: false, error: state.error ?? 'Please try again' };
    const deadline = Date.now() + timeoutMs;
    while (LIVE.has(state.phase ?? '')) {
      if (Date.now() >= deadline) return { success: false, error: 'Still searching. New sources will appear under Pending review.' };
      await advanceSourceSearch(artistId);
      await sleep(pollMs);
      const polled = await fetch(`${url}?requestId=${requestId}`, { ...init, headers: { Authorization: `Bearer ${(await getAccessToken()) ?? token}` } });
      state = await polled.json().catch(() => ({}));
      if (!polled.ok) return { success: false, error: state.error ?? 'Please try again' };
    }
    if (state.phase === 'done') return { success: true, count: state.count ?? 0 };
    return { success: false, error: "The search didn't finish. Please try again later." };
  } catch {
    return { success: false, error: 'Please try again' };
  }
}
