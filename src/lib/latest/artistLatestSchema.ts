import { z } from 'zod';

const url = z.string().url().refine(value => {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
});

const card = z.object({
    id: z.string().max(200),
    kind: z.enum(['release', 'instagram', 'interview', 'moment']),
    title: z.string().max(2000),
    text: z.string().max(30000),
    date: z.string().max(100),
    imageUrl: url.nullable(),
    imageCaption: z.string().max(2000),
    sourceUrl: url.nullable(),
    sourceLabel: z.string().max(200),
    imageDimensions: z.object({ width: z.number().positive(), height: z.number().positive() }).optional(),
    momentKind: z.enum(['video', 'audio', 'image', 'writing', 'other']).optional(),
    listeningLinks: z.array(z.object({ siteName: z.string(), href: url, label: z.string(), iconSrc: z.string() })).max(10).optional(),
});

/** What `GET /api/artist/{id}/latest` on MusicNerdAPI returns. */
export const artistLatestSchema = z.object({
    status: z.literal('ok'),
    items: z.array(card).max(30),
    unavailable: z.boolean(),
    coverage: z.array(z.object({
        provider: z.enum(['spotify', 'deezer', 'inprocess']),
        status: z.enum(['checked', 'failed', 'missing', 'disconnected']),
    })).max(3),
});
