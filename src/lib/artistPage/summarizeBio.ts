/**
 * A page description from an About: a couple of sentences, cut on a sentence
 * boundary when there is one in range, since a description that ends
 * mid-clause reads as broken rather than truncated.
 *
 * @param bio - The About.
 * @param max - The longest description allowed.
 * @returns The description.
 */
export function summarizeBio(bio: string, max = 300): string {
    const text = bio.trim().replace(/\s+/g, ' ');
    if (text.length <= max) return text;
    const cut = text.slice(0, max);
    const lastStop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
    return lastStop > max * 0.5 ? cut.slice(0, lastStop + 1) : `${cut.trimEnd()}…`;
}
