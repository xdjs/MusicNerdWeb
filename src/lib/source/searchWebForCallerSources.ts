import { getAccessToken } from '@privy-io/react-auth';
import { searchWebForSources } from '@/app/actions/dashboardActions';

/**
 * Search the web for new Lore sources as the signed-in caller, who is the
 * holder of the Privy access token. Moves to MusicNerdAPI with #1589.
 *
 * @param artistId - The artist to search for.
 */
export async function searchWebForCallerSources(artistId: string) {
  return searchWebForSources(artistId, await getAccessToken().catch(() => null));
}
