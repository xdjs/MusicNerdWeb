import { z } from 'zod';

const text = z.string().nullable();
const size = z.number().nullable();

/** One approved public source. Its saved text is never sent. */
const source = z.object({
    id: z.string(), artistId: z.string(), url: z.string(), title: text, snippet: text, type: text,
    status: z.enum(['pending', 'approved', 'rejected']), publication: z.string(), origin: z.string(), activityId: text,
    fileName: text, fileSize: size, filePath: text, contentType: text, extractedText: text, ogImage: text,
    podcastEpisodeKey: text, podcastShowTitle: text, podcastEpisodeTitle: text, publishedAt: text,
    createdAt: z.string(), updatedAt: text,
});

const link = z.object({
    siteName: z.string(), artistUrl: z.string(), cardPlatformName: text, siteImage: text, isMonetized: z.boolean(),
    platformTypeList: z.array(z.enum(['social', 'web3', 'listen'])).nullable(),
});

/** What `GET /api/artist/{id}` on MusicNerdAPI returns. */
export const artistPageSchema = z.object({
    status: z.literal('ok'),
    artist: z.object({
        id: z.string(), name: text, bio: text, spotify: text, deezer: text, customImage: text,
        headerImagePosition: z.object({ imageUrl: z.string(), y: z.number() }).nullable(),
        linkOrder: z.object({ links: z.array(z.string()).optional(), support: z.array(z.string()).optional() }).nullable(),
        createdAt: text,
    }),
    claimStatus: z.enum(['approved', 'pending']).nullable(),
    about: z.object({
        bio: z.string(), kind: z.enum(['official', 'researched']),
        sources: z.array(z.object({ id: z.string(), url: z.string(), label: z.string() })),
    }).nullable(),
    imageUrl: text,
    links: z.array(link),
    sources: z.array(source),
    hiddenLinkSourceIds: z.array(z.string()),
    linkRevision: z.string(),
});
