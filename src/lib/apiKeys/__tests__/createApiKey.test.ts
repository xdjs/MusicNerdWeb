import { createApiKey } from '../createApiKey';
import { requestUserApi } from '@/lib/user/requestUserApi';

jest.mock('@/lib/user/requestUserApi', () => ({ requestUserApi: jest.fn() }));
const request = requestUserApi as jest.Mock;
beforeEach(() => jest.clearAllMocks());

it('creates a named key and returns it with its record', async () => {
  const apiKey = { id: 'k1', name: 'Server', createdAt: '2026-12-14T20:00:00.000Z' };
  request.mockResolvedValue(new Response(JSON.stringify({ status: 'ok', key: 'nerd_sk_x', apiKey }), { status: 201 }));
  expect(await createApiKey('Server')).toEqual({ key: 'nerd_sk_x', apiKey });
  expect(request).toHaveBeenCalledWith('/api/keys', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Server' }),
  });
});
it('throws the API error', async () => {
  request.mockResolvedValue(new Response(JSON.stringify({ status: 'error', error: 'name must be 1 to 100 characters' }), { status: 400 }));
  await expect(createApiKey('')).rejects.toThrow('name must be 1 to 100 characters');
});
