"use client";

import type { Artist, ArtistVaultSource, UrlMap } from "@/server/db/DbTypes";
import type { ArtistLink } from "@/server/utils/queries/artistQueries";
import type { ProfileLink } from "@/lib/artist/artistProfileLinks";
import { getSourceLinks } from "@/lib/musicLinks/getSourceLinks";
import ArtistLinksGrid from "@/app/_components/ArtistLinksGrid";
import AddArtistData from "./AddArtistData";
import RevealSection from "./RevealSection";
import ResearchPending from "./onboarding/ResearchPending";
import ResearchNewCount from "./onboarding/ResearchNewCount";

/** The Links section: listening, social and support links share one destination. */
export default function ArtistLinksSection({ artist, artistLinks, profileLinks, publicLinkSources, approvedSources, platformImage, urlMapList, addLinkPrefill, directEdit, autoApprove }: {
    artist: Artist;
    artistLinks: ArtistLink[];
    profileLinks: ProfileLink[];
    /** Approved sources not blocked as conflicting or hidden links. */
    publicLinkSources: ArtistVaultSource[];
    approvedSources: ArtistVaultSource[];
    platformImage: string | null;
    urlMapList: UrlMap[];
    addLinkPrefill?: string;
    directEdit: boolean;
    autoApprove: boolean;
}) {
    const links = getSourceLinks(publicLinkSources, profileLinks, "links", approvedSources);
    const support = getSourceLinks(publicLinkSources, profileLinks, "support", approvedSources);
    const add = { artist, spotifyImg: platformImage ?? "", availableLinks: urlMapList, directEdit, autoApprove };
    return (
        <RevealSection editable id="mn-links" className="glass p-4 sm:p-5 space-y-3 transition-shadow has-[[data-research-new]]:ring-2 has-[[data-research-new]]:ring-highlightpink/70">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5"><h2 className="text-black dark:text-white text-xl font-bold">Links</h2><ResearchNewCount kind="links" keys={profileLinks.map(link => link.siteName)} /></div>
                <AddArtistData {...add} isOpenOnLoad={!!addLinkPrefill} prefillUrl={addLinkPrefill} />
            </div>
            <ResearchPending step="profiles" skeleton="links" label="finding your profiles…" arrivedLabel="Your links are ready">
                <ArtistLinksGrid supplementalLinks={links} isMonetized={false} hasSupplementalLinks={links.length > 0} artist={artist} artistLinks={artistLinks} availableLinks={urlMapList} />
            </ResearchPending>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/10 pt-5 dark:border-white/10">
                <h3 className="text-black dark:text-white text-base font-semibold">Support the artist</h3>
                <AddArtistData {...add} isOpenOnLoad={false} />
            </div>
            <ArtistLinksGrid supplementalLinks={support} isMonetized={true} hasSupplementalLinks={support.length > 0} artist={artist} artistLinks={artistLinks} availableLinks={urlMapList} />
        </RevealSection>
    );
}
