import { fetchApiKeys } from '../fetchApiKeys';
import { requestUserApi } from '@/lib/user/requestUserApi';

jest.mock('@/lib/user/requestUserApi', () => ({ requestUserApi: jest.fn() }));
const request = requestUserApi as jest.Mock;
beforeEach(() => jest.clearAllMocks());

it("returns the signed-in user's live keys", async () => {
  const keys = [{ id: 'k1', name: 'Server', createdAt: '2026-12-14T20:00:00.000Z' }];
  request.mockResolvedValue(new Response(JSON.stringify({ status: 'ok', keys })));
  expect(await fetchApiKeys()).toEqual(keys);
  expect(request).toHaveBeenCalledWith('/api/keys');
});
it('throws the API error', async () => {
  request.mockResolvedValue(new Response(JSON.stringify({ status: 'error', error: 'Not signed in' }), { status: 401 }));
  await expect(fetchApiKeys()).rejects.toThrow('Not signed in');
});
