import { fetchPlatformArtist } from "@/lib/musicPlatform/fetchPlatformArtist";
import AddArtistContent from "./_components/AddArtistContent";

export default async function AddArtistPage({
    searchParams,
}: {
    searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
    const params = await searchParams;
    const deezerId = params.deezer;
    const spotifyId = params.spotify;
    const platform = deezerId ? 'deezer' : spotifyId ? 'spotify' : null;
    const platformId = deezerId || spotifyId;

    if (!platform || !platformId) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center gap-4">
                <div className="text-xl">No artist ID provided</div>
            </div>
        );
    }

    let unavailable = false;
    const artistData = await fetchPlatformArtist(platform, platformId).catch(error => {
        console.error("[add-artist]", error);
        unavailable = true;
        return null;
    });

    if (!artistData) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center gap-4">
                <div className="text-red-500 text-xl">{unavailable ? `Could not reach ${platform}. Please try again later.` : `Could not find artist on ${platform}`}</div>
            </div>
        );
    }

    return <AddArtistContent initialArtist={artistData} />;
}
