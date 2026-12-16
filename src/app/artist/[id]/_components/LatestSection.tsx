'use client';

import type { ReleaseSource } from '@/lib/artist/releaseListeningLinks';
import type { ProfileLink } from '@/lib/artist/artistProfileLinks';
import LatestCards from './LatestCards';
import LatestRefreshControl from './LatestRefreshControl';
import { useArtistLatest } from './useArtistLatest';

const NO_SOURCES: ReleaseSource[] = [];
const NO_LINKS: ProfileLink[] = [];

export default function LatestSection({ artistId, artistName, imageUrl, sources = NO_SOURCES, listenLinks = NO_LINKS }: { artistId: string; artistName: string | null; imageUrl: string; sources?: ReleaseSource[]; listenLinks?: ProfileLink[] }) {
    const { items, failedSources, isPending, isError } = useArtistLatest(artistId, artistName ?? '', sources, listenLinks);
    if (isPending) return <section id="mn-latest" className="glass p-5" aria-busy="true"><h2 className="text-xl font-bold">Latest</h2><p role="status" className="mt-2 text-sm text-muted-foreground">Loading updates…</p></section>;
    // Keyed by artist, as the hero and the rail are: client navigation between profiles
    // reuses this tree, and the open dialog and scroll belong to one artist. The
    // refresh control shows itself only to an editor in edit mode.
    return <LatestCards showFilters={false} refreshControl={<LatestRefreshControl key={artistId} artistId={artistId} />} key={artistId} artistName={artistName ?? 'this artist'} artistImage={imageUrl} unavailable={isError || failedSources.length > 0} unavailableSources={failedSources} items={items} artistListeningLinks={listenLinks} />;
}
