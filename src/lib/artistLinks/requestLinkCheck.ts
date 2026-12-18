import { getAccessToken } from '@privy-io/react-auth';
import { musicNerdApiUrl } from '@/lib/musicNerdApi/musicNerdApiUrl';

/**
 * Ask MusicNerdAPI (`POST /api/validateLink`) whether a profile page exists, with the current Privy token.
 *
 * @returns False only when the API says the page is missing; a failed check never blocks the link.
 */
export async function requestLinkCheck(url: string): Promise<boolean> {
  try {
    const token = await getAccessToken();
    const response = await fetch(musicNerdApiUrl('/api/validateLink'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ url }),
      credentials: 'omit',
    });
    const data = await response.json();
    return data.valid !== false;
  } catch {
    return true;
  }
}
