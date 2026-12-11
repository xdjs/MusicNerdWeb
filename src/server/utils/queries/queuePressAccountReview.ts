import { sql } from 'drizzle-orm';
import { db } from '@/server/db/drizzle';
import { getArtistOperationOwnership } from '@/server/utils/artistOperationContext';
import { contradictsScrapedPosts, handleBelongsToAnotherArtist } from '@/server/utils/artistIdentityGuards';
import { pressAccountReviewCandidates } from '@/lib/source/pressAccountReviewCandidates';
import { lockScopedArtistWrite } from './ownershipWrites';

/** Save only private link suggestions; neither verify nor replace a public account here. */
export async function queuePressAccountReview(
    artistId: string,
    artist: Record<string, unknown>,
    urls: string[],
    seen: Set<string>,
    outOfBudget: (phase: string) => boolean,
): Promise<void> {
    if (!getArtistOperationOwnership(artistId)) return;
    for (const { site, id, url } of pressAccountReviewCandidates(urls, artist)) {
        if (seen.size >= 3 || outOfBudget("account suggestion")) return;
        if (seen.has(url)) continue;
        if (await handleBelongsToAnotherArtist(artistId, site, id)) continue;
        if (await contradictsScrapedPosts(artistId, site, id)) continue;
        if (outOfBudget("account suggestion write")) return;
        await db.transaction(async tx => {
            await lockScopedArtistWrite(tx, artistId);
            await tx.execute(sql`
                insert into ugcresearch (artist_id, name, site_name, site_username, ugc_url, origin, accepted)
                select a.id, a.name, ${site}, ${id}, ${url}, 'research', false
                from artists a where a.id = ${artistId}::uuid
                  and (a.spotify is not distinct from ${artist.spotify ?? null} and a.deezer is not distinct from ${artist.deezer ?? null})
                  and nullif(trim(to_jsonb(a)->>(${site}::text)), '') is null
                  and not exists (select 1 from ugcresearch u where u.artist_id = a.id
                    and u.site_name = ${site} and lower(u.site_username) = ${id})
            `);
        });
        seen.add(url);
    }
}
