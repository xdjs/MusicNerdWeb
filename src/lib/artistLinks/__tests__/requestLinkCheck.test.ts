import { getAccessToken } from '@privy-io/react-auth';
import { requestLinkCheck } from '../requestLinkCheck';

jest.mock('@privy-io/react-auth', () => ({ getAccessToken: jest.fn() }));
jest.mock('@/lib/musicNerdApi/musicNerdApiUrl', () => ({ musicNerdApiUrl: (path: string) => `https://api.test${path}` }));

const URL = 'https://soundcloud.com/pete';
const originalFetch = global.fetch;
const answer = (body: unknown) => {
  global.fetch = jest.fn().mockResolvedValue({ json: async () => body }) as unknown as typeof fetch;
};

describe('requestLinkCheck', () => {
  beforeEach(() => (getAccessToken as jest.Mock).mockResolvedValue('token-1'));
  afterEach(() => { global.fetch = originalFetch; });

  it('sends the sign-in token and returns what the API says', async () => {
    answer({ status: 'ok', valid: false, reason: '404 Not Found' });
    expect(await requestLinkCheck(URL)).toBe(false);
    expect(fetch).toHaveBeenCalledWith('https://api.test/api/validateLink', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer token-1' },
      body: JSON.stringify({ url: URL }),
      credentials: 'omit',
    });
    answer({ status: 'ok', valid: true });
    expect(await requestLinkCheck(URL)).toBe(true);
  });

  it('does not block the link when the session expired or the API is down', async () => {
    (getAccessToken as jest.Mock).mockResolvedValue(null);
    answer({ status: 'error', error: 'Not signed in' });
    expect(await requestLinkCheck(URL)).toBe(true);
    global.fetch = jest.fn().mockRejectedValue(new Error('offline')) as unknown as typeof fetch;
    expect(await requestLinkCheck(URL)).toBe(true);
  });
});
