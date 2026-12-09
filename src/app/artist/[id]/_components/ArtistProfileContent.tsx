"use client";

import type { PublicArtistAbout } from '@/lib/bio/types';
import type { ReactNode } from "react";
import type { Artist, ArtistVaultSource, UrlMap } from "@/server/db/DbTypes";
import type { ArtistLink } from "@/server/utils/queries/artistQueries";
import { customImageUrl } from "@/lib/artist/customImageUrl";
import { getProfileLinks, getListeningLinks } from "@/lib/artist/artistProfileLinks";
import { isRealBio } from "@/lib/bio/bioConstants";
import EditModeToggle from "@/app/_components/EditModeToggle";
import ArtistAskSheet from "./ArtistAskSheet";
import ArtistLinksSection from "./ArtistLinksSection";
import ClaimButton from "./ClaimButton";
import ArtistClaimBadge from "./ArtistClaimBadge";
import HeroSection from "./HeroSection";
import StoryButton from "./stories/StoryButton";
import KnowledgeSection from "./KnowledgeSection";
import ProfileSectionNav from "./ProfileSectionNav";
import ResearchEditBoundary from "./onboarding/ResearchEditBoundary";
import VaultSection from "./VaultSection";

/** The artist page's content, hero through the Ask sheet. While a fresh claim's
 *  onboarding runs, research paints it in place: Links, Lore and About show a
 *  loading state until their step is confirmed (docs/research-view.md).
 *  Latest is server-rendered and arrives as a slot. */
export default function ArtistProfileContent({
    interviewAction, latest, artist, publicAbout, imageUrl, platformImage, artistLinks, approvedSources, pendingSources, urlMapList, addLinkPrefill,
    blockedMusicSourceIds = [], isClaimed, isClaimedByUser, isPending, isPendingByUser, canEdit, autoApprove, canPublishSources = false, claimStatusKnown = true, researching = false,
}: {
    interviewAction?: ReactNode;
    /** The Latest section, server-rendered. */
    latest: ReactNode;
    artist: Artist;
    publicAbout?: PublicArtistAbout | null;
    imageUrl: string;
    platformImage: string | null;
    artistLinks: ArtistLink[];
    approvedSources: ArtistVaultSource[];
    blockedMusicSourceIds?: string[];
    pendingSources: ArtistVaultSource[];
    urlMapList: UrlMap[];
    addLinkPrefill?: string;
    isClaimed: boolean;
    claimStatusKnown?: boolean;
    isClaimedByUser: boolean;
    isPending: boolean;
    isPendingByUser: boolean;
    canEdit: boolean;
    /** Admin and whitelisted additions are auto-approved UGC, so they appear in
     *  the feed; claim owners keep direct editing (`isClaimedByUser`). */
    autoApprove: boolean;
    canPublishSources?: boolean;
    /** Existing server onboarding flag for Ask; editing uses the active build context. */
    researching?: boolean;
}) {
    const heroBio = artist.bio && isRealBio(artist.bio) ? artist.bio : null;
    const profileLinks = [...getProfileLinks(artist, artistLinks, "links"), ...getProfileLinks(artist, artistLinks, "support")];
    const publicLinkSources = approvedSources.filter(source => !blockedMusicSourceIds.includes(source.id));
    const listenLinks = getListeningLinks(artist, artistLinks, publicLinkSources);
    return (
        <ResearchEditBoundary>
                <HeroSection key={artist.id} imageUrl={imageUrl}
                    initialPosition={artist.headerImagePosition?.imageUrl === imageUrl ? artist.headerImagePosition.y : 0}
                    hasPortrait={!!(customImageUrl(artist.customImage) || platformImage)}
                    artistName={artist.name ?? "Artist"} artistId={artist.id}
                    bio={heroBio} publicAbout={publicAbout} listenLinks={listenLinks}
                    statusBadge={<div className="flex items-center gap-2">
                        <StoryButton key={`stories:${artist.id}`} artistId={artist.id} artistName={artist.name ?? "Artist"} canRegenerate={canEdit} />
                        {claimStatusKnown && <ArtistClaimBadge key={`${artist.id}:${isClaimed}`} isClaimed={isClaimed} />}
                    </div>}>
                    <div role="group" aria-label="Manage artist profile" className="flex shrink-0 items-center gap-2">
                        {claimStatusKnown && <ClaimButton
                            artistId={artist.id}
                            isClaimed={isClaimed}
                            isClaimedByUser={isClaimedByUser}
                            isPending={isPending}
                            isPendingByUser={isPendingByUser}
                            compactOnMobile
                        />}
                        {canEdit && <EditModeToggle compactOnMobile />}
                    </div>
                    {interviewAction}
                </HeroSection>

                <ProfileSectionNav key={`sections:${artist.id}`} />

                {latest}

                <ArtistLinksSection artist={artist} artistLinks={artistLinks} profileLinks={profileLinks} publicLinkSources={publicLinkSources}
                    approvedSources={approvedSources} platformImage={platformImage} urlMapList={urlMapList} addLinkPrefill={addLinkPrefill}
                    directEdit={isClaimedByUser} autoApprove={autoApprove} />
                <div id="mn-lore">
                    <VaultSection canPublishSources={canPublishSources} artistId={artist.id} isClaimed={isClaimed} autoApprove={autoApprove} pendingSources={pendingSources} approvedSources={approvedSources} />
                </div>
                <div id="mn-knowledge"><KnowledgeSection artistId={artist.id} /></div>
                <ArtistAskSheet key={`ask:${artist.id}`} artistId={artist.id} artistName={artist.name ?? "this artist"} researching={researching} />
        </ResearchEditBoundary>
    );
}
