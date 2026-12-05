import { getAccessToken } from '@privy-io/react-auth';
import { musicNerdApiUrl } from '@/lib/musicNerdApi/musicNerdApiUrl';

export type LoreSourcePublication = 'inherit' | 'public' | 'private';

/**
 * An admin's publication decision on one approved source revision, on MusicNerdAPI
 * with the current Privy token. `expectedUpdatedAt` goes exactly as read: rounding it
 * makes it a different revision.
 *
 * @returns `success` and the source's new revision, or the API's `error`. Throws when
 *   the request itself failed, because the outcome is then unknown and must not be retried.
 */
export async function setLoreSourcePublication(
  artistId: string,
  sourceId: string,
  decision: { publication: LoreSourcePublication; expectedUpdatedAt: string | null },
): Promise<{ success: boolean; error?: string; updatedAt?: string | null }> {
  const token = await getAccessToken();
  if (!token) return { success: false, error: 'Please sign in again.' };
  const response = await fetch(musicNerdApiUrl(`/api/artist/${artistId}/knowledge/sources/${sourceId}/publication`), {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(decision),
    credentials: 'omit',
    redirect: 'error',
    cache: 'no-store',
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) return { success: false, error: json.error ?? 'Could not save. Reload and try again.' };
  return { success: true, updatedAt: json.updatedAt };
}
