// @ts-nocheck
/**
 * What we ask search engines to read.
 *
 * There was no sitemap worth the name: one url, the homepage, against 41,988
 * artist pages — so every bit of structured data on those pages sat somewhere
 * a crawler had no route to.
 *
 * And no bar. Two earlier versions filtered, first to pages with prose and then
 * to pages with three or more links, on a rule about auto-generated filler that
 * does not describe a database record. Pete settled it: no artist profile is
 * excluded.
 */
import { jest } from '@jest/globals';

const directory = jest.fn();
jest.mock('@/lib/artistDirectory/fetchArtistDirectory', () => ({ fetchArtistDirectory: (...a) => directory(...a) }));

describe('sitemap', () => {
    beforeEach(() => { jest.resetModules(); });

    async function load(artists, total = artists.length) {
        directory.mockReset().mockResolvedValue({ total, artists });
        return import('../sitemap');
    }

    it('lists every artist, with no bar on what is on the page', async () => {
        const { default: sitemap } = await load([{ id: 'a1', updatedAt: '2026-08-20T00:00:00Z' }, { id: 'a2', updatedAt: '2026-08-21T00:00:00Z' }]);
        const urls = (await sitemap({ id: 0 })).map(e => e.url);
        expect(urls).toContain('https://musicnerd.net/artist/a1');
        expect(urls).toContain('https://musicnerd.net/artist/a2');
    });

    it('carries when each artist last changed', async () => {
        const { default: sitemap } = await load([{ id: 'a1', updatedAt: '2026-08-20T00:00:00Z' }, { id: 'a2', updatedAt: '2026-08-21T00:00:00Z' }]);
        const out = await sitemap({ id: 0 });
        expect(out.find(e => e.url.endsWith('a1')).lastModified).toEqual(new Date('2026-08-20T00:00:00Z'));
    });

    it('splits into enough chunks to stay under the 50,000 limit', async () => {
        // A sitemap holds fifty thousand urls; there are nearly forty-two
        // thousand artists and the number only goes up. The previous answer was
        // to truncate silently, which is the failure nobody notices until an
        // artist asks why they are not in Google.
        const { generateSitemaps } = await load([], 41_988);
        expect(await generateSitemaps()).toEqual([{ id: 0 }, { id: 1 }, { id: 2 }]);
    });

    it('always produces at least one chunk, even with nothing to list', async () => {
        const { generateSitemaps } = await load([], 0);
        expect(await generateSitemaps()).toEqual([{ id: 0 }]);
    });

    it('puts the pages that are not artists in the first chunk only', async () => {
        const { default: sitemap } = await load([{ id: 'a1', updatedAt: '2026-08-21T00:00:00Z' }]);
        expect((await sitemap({ id: 0 })).map(e => e.url)).toContain('https://musicnerd.net/');
        expect((await sitemap({ id: 1 })).map(e => e.url)).not.toContain('https://musicnerd.net/');
    });

    it('lists the Terms and Privacy pages in the first chunk', async () => {
        const { default: sitemap } = await load([]);
        const urls = (await sitemap({ id: 0 })).map(e => e.url);
        expect(urls).toEqual(expect.arrayContaining(['https://musicnerd.net/terms', 'https://musicnerd.net/privacy']));
    });

    it('treats the id Next passes as a string', async () => {
        // Next hands the route its id from the url, so chunk 0 arrives as "0";
        // a strict check against the number 0 left the homepage, leaderboard,
        // Terms and Privacy out of every live sitemap.
        const { default: sitemap } = await load([]);
        const urls = (await sitemap({ id: '0' })).map(e => e.url);
        expect(urls).toEqual(expect.arrayContaining(['https://musicnerd.net/', 'https://musicnerd.net/terms', 'https://musicnerd.net/privacy']));
    });

    it('asks for its own window of the directory', async () => {
        const { default: sitemap } = await load([]);
        await sitemap({ id: 2 });
        expect(directory).toHaveBeenLastCalledWith(20_000, 40_000);
    });

    it('still returns a usable sitemap when the directory cannot be read', async () => {
        // A sitemap that 500s is worse than a short one — a crawler treats the
        // error as a reason to back off the whole site.
        const { default: sitemap } = await load([]);
        directory.mockRejectedValue(new Error('API down'));
        const out = await sitemap({ id: 0 });
        expect(out).toHaveLength(4);   // home, leaderboard, terms, privacy
        expect(out[0].url).toBe('https://musicnerd.net/');
    });
});

describe('robots', () => {
    beforeEach(() => { jest.resetModules(); });

    it('names every sitemap chunk, since there is no index at the old path', async () => {
        directory.mockResolvedValue({ total: 41_988, artists: [] });
        const { default: robots } = await import('../robots');
        const out = await robots();
        expect(out.sitemap).toEqual([
            'https://musicnerd.net/sitemap/0.xml',
            'https://musicnerd.net/sitemap/1.xml',
            'https://musicnerd.net/sitemap/2.xml',
        ]);
        expect(out.rules).toMatchObject({ allow: '/' });
    });

    it('still serves a robots.txt when the count cannot be read', async () => {
        directory.mockRejectedValue(new Error('API down'));
        const { default: robots } = await import('../robots');
        // One chunk named is worth serving; a 500 tells a crawler to stay away.
        expect((await robots()).sitemap).toEqual(['https://musicnerd.net/sitemap/0.xml']);
    });
});
