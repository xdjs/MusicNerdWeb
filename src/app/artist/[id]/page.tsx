import { notFound } from "next/navigation";
import type { Metadata } from "next";
import AutoRefresh from "@/app/_components/AutoRefresh";
import { getListeningLinks, getProfileLinks } from "@/lib/artist/artistProfileLinks";
import { buildArtistMetadata } from "@/lib/artistPage/buildArtistMetadata";
import { fetchArtistPage } from "@/lib/artistPage/fetchArtistPage";
import { getAddLinkPrefill } from "@/lib/artistPage/getAddLinkPrefill";
import { isNewArtist } from "@/lib/artistPage/isNewArtist";
import { getSourceLinks } from "@/lib/musicLinks/getSourceLinks";
import ArtistJsonLd from "./_components/ArtistJsonLd";
import ArtistProfileView from "./_components/ArtistProfileView";
import LatestSection from "./_components/LatestSection";
import OutboundClickTracker from "./_components/OutboundClickTracker";
import SeoArtistLinks from "./_components/SeoArtistLinks";

type ArtistProfileProps = {
    params: Promise<{ id: string }>;
    searchParams?: Promise<{ addLink?: string | string[]; tourPreview?: string }>;
}

export async function generateMetadata({ params }: ArtistProfileProps): Promise<Metadata> {
    const page = await fetchArtistPage((await params).id);
    const imageOrigin = process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}` : 'https://musicnerd.net';
    return buildArtistMetadata(page?.artist ?? null, imageOrigin);
}

/** The public page, read from MusicNerdAPI. The claimant and admins get the
 *  stored About and every source on the client (ArtistProfileView). */
export default async function ArtistProfile({ params, searchParams }: ArtistProfileProps) {
    const { id } = await params;
    const { addLink, tourPreview: tourPreviewParam } = (await searchParams) ?? {};
    const tourPreview = (process.env.NODE_ENV === 'development' || process.env.VERCEL_ENV === 'preview') && tourPreviewParam === "1";

    const page = await fetchArtistPage(id);
    if (!page) return notFound();
    const { artist, claimStatus, about, links, sources, hiddenLinkSourceIds } = page;

    const imageUrl = page.imageUrl ?? "/default_pfp_pink.png";
    const linkSources = sources.filter(source => !hiddenLinkSourceIds.includes(source.id));
    const supportLinks = getProfileLinks(artist, links, "support");
    const hasSupportLinks = supportLinks.length > 0 || getSourceLinks(linkSources, [], "support").length > 0;

    return (
        <>
            <ArtistProfileView
                tourPreview={tourPreview}
                hasSupportLinks={hasSupportLinks}
                researchLinks={[...getProfileLinks(artist, links, "links"), ...supportLinks].map(link => link.siteName)}
                // ArtistProfileView decides who watches: the artist's adder or an admin.
                watchDirectory={!claimStatus && isNewArtist(artist.createdAt) ? page.linkRevision : null}
                content={{
                    publicAbout: about,
                    artist,
                    imageUrl,
                    hasPortrait: page.imageUrl !== null,
                    artistLinks: links,
                    blockedMusicSourceIds: hiddenLinkSourceIds,
                    approvedSources: sources,
                    addLinkPrefill: getAddLinkPrefill(addLink),
                    isClaimed: claimStatus === "approved",
                    isPending: claimStatus === "pending",
                    latest: (
                        <LatestSection artistId={id} artistName={artist.name} imageUrl={imageUrl} sources={sources.map(({ url, title }) => ({ url, title }))} listenLinks={getListeningLinks(artist, links, linkSources)} />
                    ),
                }}
            >
                <AutoRefresh showLoading={false} />
                <OutboundClickTracker />
            </ArtistProfileView>
            <SeoArtistLinks artist={artist} artistLinks={links} />
            <ArtistJsonLd artist={artist} artistLinks={links} imageUrl={imageUrl} pageUrl={`https://musicnerd.net/artist/${id}`} />
        </>
    );
}
