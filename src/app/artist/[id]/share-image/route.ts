import { getShareProposalOptions } from '@/lib/artistShare/getShareProposalOptions';
import { renderArtistShareProposal } from '@/server/utils/artistShare/renderArtistShareProposal';
import { fetchArtistPage } from '@/lib/artistPage/fetchArtistPage';
import { isRealBio } from '@/lib/bio/bioConstants';
import { loadSharePortrait } from '@/server/utils/artistShare/loadSharePortrait';
import { renderArtistShareImage } from '@/server/utils/artistShare/renderArtistShareImage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const proposal = getShareProposalOptions(new URL(request.url).searchParams, process.env.NODE_ENV === 'development' || process.env.VERCEL_ENV === 'preview');
    const { id } = await params;
    try {
        const page = await fetchArtistPage(id);
        if (!page) return new Response('Artist not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
        const { artist, imageUrl } = page;
        const publicBio = artist.bio && isRealBio(artist.bio) ? artist.bio : null;
        const portrait = await loadSharePortrait(imageUrl, id, !proposal);
        // Finish rendering before returning so a failed render cannot stream a broken card.
        let bytes: ArrayBuffer;
        try {
            bytes = await (proposal
                ? renderArtistShareProposal(artist.name ?? 'Unknown Artist', portrait, publicBio, proposal.layout, proposal.palette, proposal.cta)
                : renderArtistShareImage(artist.name ?? 'Unknown Artist', portrait)).arrayBuffer();
        } catch {
            bytes = await renderArtistShareImage('this artist', null).arrayBuffer();
        }
        return new Response(bytes, { headers: {
            'Content-Type': 'image/png',
            'Cache-Control': proposal ? 'private, no-store' : 'public, max-age=3600, s-maxage=3600',
            'X-Content-Type-Options': 'nosniff',
        } });
    } catch {
        return new Response('Preview temporarily unavailable', { status: 503, headers: { 'Cache-Control': 'no-store' } });
    }
}
