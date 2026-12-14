import { requestUserApi } from '@/lib/user/requestUserApi';
import { readOAuthResponse } from '@/lib/oauth/readOAuthResponse';

/**
 * Revoke one of the signed-in user's API keys; it stops working at once.
 *
 * @param id - The key's ID, from the list.
 */
export async function deleteApiKey(id: string): Promise<void> {
  await readOAuthResponse(await requestUserApi(`/api/keys/${encodeURIComponent(id)}`, { method: 'DELETE' }));
}
