import { deleteApiKey } from '../deleteApiKey';
import { requestUserApi } from '@/lib/user/requestUserApi';

jest.mock('@/lib/user/requestUserApi', () => ({ requestUserApi: jest.fn() }));
const request = requestUserApi as jest.Mock;
beforeEach(() => jest.clearAllMocks());

it('revokes the key by its encoded ID', async () => {
  request.mockResolvedValue(new Response(JSON.stringify({ status: 'ok' })));
  await deleteApiKey('k/1');
  expect(request).toHaveBeenCalledWith('/api/keys/k%2F1', { method: 'DELETE' });
});
it('throws the API error', async () => {
  request.mockResolvedValue(new Response(JSON.stringify({ status: 'error', error: 'Not signed in' }), { status: 401 }));
  await expect(deleteApiKey('k1')).rejects.toThrow('Not signed in');
});
