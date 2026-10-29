import { setSourcePublicationAction } from '../setSourcePublicationAction';
import { verifyPrivyToken } from '@/server/utils/privy';
import { getUserByPrivyId } from '@/server/utils/queries/userQueries';
import { setSourcePublication } from '@/server/utils/contributions/setSourcePublication';
import { revalidatePath } from 'next/cache';
jest.mock('@/server/utils/privy', () => ({ verifyPrivyToken: jest.fn() }));
jest.mock('@/server/utils/queries/userQueries', () => ({ getUserByPrivyId: jest.fn() }));
jest.mock('@/server/utils/contributions/setSourcePublication', () => ({ setSourcePublication: jest.fn() }));
jest.mock('next/cache', () => ({ revalidatePath: jest.fn() }));
const input = { sourceId: '11111111-1111-4111-8111-111111111111', publication: 'public', expectedUpdatedAt: '2026-01-01T00:00:00Z' };
const signedIn = (id: string) => {
  (verifyPrivyToken as jest.Mock).mockResolvedValue({ userId: 'did:privy:x', linkedAccounts: [] });
  (getUserByPrivyId as jest.Mock).mockResolvedValue({ id });
};
beforeEach(() => jest.resetAllMocks());
it.each([[null], ['bad-token']])('refuses a caller without a verified Privy token (%j) without mutation', async token => {
  (verifyPrivyToken as jest.Mock).mockResolvedValue(null);
  expect(await setSourcePublicationAction(input, token)).toEqual({ success: false, error: 'Not authenticated.' });
  expect(setSourcePublication).not.toHaveBeenCalled();
});
it('refuses a verified Privy user with no Music Nerd account', async () => {
  (verifyPrivyToken as jest.Mock).mockResolvedValue({ userId: 'did:privy:x', linkedAccounts: [] });
  (getUserByPrivyId as jest.Mock).mockResolvedValue(undefined);
  expect(await setSourcePublicationAction(input, 'token')).toEqual({ success: false, error: 'Not authenticated.' });
  expect(setSourcePublication).not.toHaveBeenCalled();
});
it('cannot take an administrator identity from input', async () => {
  signedIn('actual-admin');
  expect((await setSourcePublicationAction({ ...input, adminId: 'spoofed' }, 'token')).success).toBe(false);
  expect(setSourcePublication).not.toHaveBeenCalled();
});
it.each(['public', 'private', 'inherit'])('invalidates affected artist after successful %s decision', async publication => {
  const decision = { ...input, publication };
  signedIn('actual-admin');
  (setSourcePublication as jest.Mock).mockResolvedValue({ artistId: 'artist', ...decision });
  expect((await setSourcePublicationAction(decision, 'token')).success).toBe(true);
  expect(verifyPrivyToken).toHaveBeenCalledWith('token');
  expect(setSourcePublication).toHaveBeenCalledWith('actual-admin', decision);
  expect(revalidatePath).toHaveBeenCalledWith('/artist/artist');
  expect(revalidatePath).toHaveBeenCalledTimes(1);
});
it('reports rejection without invalidating or leaking database errors', async () => {
  signedIn('user');
  (setSourcePublication as jest.Mock).mockRejectedValue(new Error('private DB details'));
  const result = await setSourcePublicationAction(input, 'token');
  expect(result.success).toBe(false);
  expect(JSON.stringify(result)).not.toContain('private DB');
  expect(revalidatePath).not.toHaveBeenCalled();
});
