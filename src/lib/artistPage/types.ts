import type { z } from 'zod';
import type { artistPageSchema } from './artistPageSchema';

/** An artist's public page, as MusicNerdAPI returns it. */
export type ArtistPage = z.infer<typeof artistPageSchema>;

/** The artist fields the page shows. */
export type ArtistProfile = ArtistPage['artist'];

/** One of the artist's saved platform links. */
export type ArtistLink = ArtistPage['links'][number];

/** A source in the artist's vault; `contributorName` is sent only to its reviewers. */
export type ArtistVaultSource = ArtistPage['sources'][number] & { contributorName?: string | null };
