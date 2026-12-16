'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { artistLatestQueryKey } from '@/lib/latest/artistLatestQueryKey';
import { fetchArtistLatest } from '@/lib/latest/fetchArtistLatest';
import { releaseListeningLinks, type ReleaseSource } from '@/lib/artist/releaseListeningLinks';
import type { ProfileLink } from '@/lib/artist/artistProfileLinks';

/** An artist's Latest cards, loaded in the browser, each release with every place to hear it. */
export function useArtistLatest(artistId: string, artistName: string, sources: ReleaseSource[], listenLinks: ProfileLink[]) {
    const { data, isPending, isError } = useQuery({
        queryKey: artistLatestQueryKey(artistId),
        queryFn: ({ signal }) => fetchArtistLatest(artistId, signal),
        retry: 1,
        staleTime: 60_000,
        refetchOnWindowFocus: false,
    });
    const items = useMemo(() => (data?.items ?? []).map(item => item.kind === 'release'
        ? { ...item, listeningLinks: releaseListeningLinks(item, artistName, sources, listenLinks) } : item),
    [data, artistName, sources, listenLinks]);
    return { items, failedSources: data?.failedSources ?? [], isPending, isError: isError && !data };
}
