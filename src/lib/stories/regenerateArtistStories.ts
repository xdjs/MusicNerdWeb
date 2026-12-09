import { requestMusicNerdApi } from "@/lib/musicNerdApi/requestMusicNerdApi";

/**
 * Asks MusicNerdAPI for a new set of the artist's stories. Only the claimant or an admin may;
 * a second call while a set is being made returns the same job.
 *
 * @param artistId - The artist.
 * @returns The API's answer, or an error to show.
 */
export function regenerateArtistStories(artistId: string) {
    return requestMusicNerdApi<{ jobId: string; alreadyRunning: boolean }>(
        `/api/artist/${encodeURIComponent(artistId)}/stories`,
        { method: "POST" },
    );
}
