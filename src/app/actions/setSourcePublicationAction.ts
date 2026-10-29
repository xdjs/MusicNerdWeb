'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { verifyPrivyToken } from '@/server/utils/privy';
import { getUserByPrivyId } from '@/server/utils/queries/userQueries';
import { setSourcePublication } from '@/server/utils/contributions/setSourcePublication';

/**
 * Authenticated admin decision on one reviewed source revision; never an artist claim.
 * The caller is the holder of the Privy access token.
 */
export async function setSourcePublicationAction(input: unknown, accessToken: string | null) {
  const parsed = z.object({
    sourceId: z.string().uuid(),
    publication: z.enum(['inherit', 'public', 'private']),
    expectedUpdatedAt: z.string().max(64).refine(value => Number.isFinite(Date.parse(value))).nullable(),
  }).strict().safeParse(input);
  if (!parsed.success) return { success: false, error: 'Invalid publication decision.' };
  const privyUser = accessToken ? await verifyPrivyToken(accessToken) : null;
  const user = privyUser ? await getUserByPrivyId(privyUser.userId) : null;
  if (!user) return { success: false, error: 'Not authenticated.' };
  try {
    const source = await setSourcePublication(user.id, parsed.data);
    revalidatePath(`/artist/${source.artistId}`);
    return { success: true, source };
  } catch {
    return { success: false, error: 'Publication decision failed. Confirm admin access and reload the source.' };
  }
}
