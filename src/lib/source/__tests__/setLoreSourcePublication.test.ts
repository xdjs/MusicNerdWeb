import { getAccessToken } from '@privy-io/react-auth';
import { setLoreSourcePublication } from '../setLoreSourcePublication';

jest.mock('@privy-io/react-auth', () => ({ getAccessToken: jest.fn() }));
jest.mock('@/lib/musicNerdApi/musicNerdApiUrl', () => ({ musicNerdApiUrl: (path: string) => `https://api-preview.test${path}` }));
const token = getAccessToken as jest.Mock;
const respond = (status: number, json: unknown) => (global.fetch as jest.Mock).mockResolvedValue({ ok: status < 400, status, json: async () => json });
const decision = { publication: 'public' as const, expectedUpdatedAt: '2026-01-01 00:00:00.123456+00' };
beforeEach(() => { jest.clearAllMocks(); token.mockResolvedValue('private-token'); global.fetch = jest.fn(); });

it('PATCHes the decision with the exact revision and bearer authorization', async () => {
  respond(200, { status: 'ok', publication: 'public', updatedAt: '2026-12-05 20:14:03.118204+00' });
  expect(await setLoreSourcePublication('a1', 's1', decision)).toEqual({ success: true, updatedAt: '2026-12-05 20:14:03.118204+00' });
  expect(fetch).toHaveBeenCalledWith('https://api-preview.test/api/artist/a1/knowledge/sources/s1/publication', {
    method: 'PATCH', headers: { Authorization: 'Bearer private-token', 'Content-Type': 'application/json' },
    body: JSON.stringify(decision), credentials: 'omit', redirect: 'error', cache: 'no-store',
  });
});
it('returns the API error message', async () => {
  respond(409, { status: 'error', error: 'Source changed or is not approved. Reload and try again.' });
  expect(await setLoreSourcePublication('a1', 's1', decision)).toEqual({ success: false, error: 'Source changed or is not approved. Reload and try again.' });
});
it('fails without a request when Privy has no token', async () => {
  token.mockResolvedValueOnce(null);
  expect((await setLoreSourcePublication('a1', 's1', decision)).error).toMatch(/sign in/);
  expect(fetch).not.toHaveBeenCalled();
});
it('throws when the outcome is unknown, so the caller never retries blindly', async () => {
  (global.fetch as jest.Mock).mockRejectedValue(new Error('offline'));
  await expect(setLoreSourcePublication('a1', 's1', decision)).rejects.toThrow('offline');
});
