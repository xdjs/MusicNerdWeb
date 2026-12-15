import { requestUserApi } from '@/lib/user/requestUserApi';
import { readOAuthResponse } from '@/lib/oauth/readOAuthResponse';
import type { CreatedApiKey } from './types';

/**
 * Make an API key for the signed-in user. The key is returned once and never again.
 *
 * @param name - What the key is for, 1 to 100 characters.
 * @returns The key and its record.
 */
export async function createApiKey(name: string): Promise<CreatedApiKey> {
  const { key, apiKey } = await readOAuthResponse<CreatedApiKey>(
    await requestUserApi('/api/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    }),
  );
  return { key, apiKey };
}
