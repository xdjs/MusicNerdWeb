/** In Process moment media types and their labels. MusicNerdAPI reads the moments. */
export type MomentKind = 'video' | 'audio' | 'image' | 'writing' | 'other';

export const MOMENT_KIND_LABELS: Record<MomentKind, string> = {
    video: 'Video',
    audio: 'Audio',
    image: 'Image',
    writing: 'Writing',
    other: 'Other',
};
