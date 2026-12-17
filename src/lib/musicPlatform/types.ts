import type { z } from 'zod';
import type { platformArtistSchema } from './platformArtistSchema';

/** An artist as Spotify or Deezer has them. */
export type MusicPlatformArtist = z.infer<typeof platformArtistSchema>;

export type MusicPlatform = MusicPlatformArtist['platform'];
