import { requestMusicNerdApi } from "@/lib/musicNerdApi/requestMusicNerdApi";

/**
 * Asks MusicNerdAPI to generate new stories for the artist; earlier ones are kept. A second
 * call while a set is being made returns the same job.
 *
 * @param artistId - The artist.
 * @returns The API's answer, or an error to show.
 */
export function generateArtistStories(artistId: string) {
    return requestMusicNerdApi<{ jobId: string; alreadyRunning: boolean }>(
        `/api/artist/${encodeURIComponent(artistId)}/stories`,
        { method: "POST" },
    );
}
