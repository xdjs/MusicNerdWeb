import { requestUserApi } from '@/lib/user/requestUserApi';
import { readOAuthResponse } from '@/lib/oauth/readOAuthResponse';
import type { ApiKey } from './types';

/**
 * The signed-in user's live API keys, newest first.
 *
 * @returns The keys, by name and creation date.
 */
export async function fetchApiKeys(): Promise<ApiKey[]> {
  const { keys } = await readOAuthResponse<{ keys: ApiKey[] }>(await requestUserApi('/api/keys'));
  return keys;
}
