jest.mock('@/server/utils/artistShare/renderArtistShareProposal', () => ({ renderArtistShareProposal: jest.fn(() => new Response('proposal')) }));
import { renderArtistShareProposal } from '@/server/utils/artistShare/renderArtistShareProposal';
/** @jest-environment node */
jest.mock('@/lib/artistPage/fetchArtistPage', () => ({ fetchArtistPage: jest.fn() }));
jest.mock('@/server/utils/artistShare/loadSharePortrait', () => ({ loadSharePortrait: jest.fn() }));
jest.mock('@/server/utils/artistShare/renderArtistShareImage', () => ({ renderArtistShareImage: jest.fn(() => new Response('png')) }));
import { GET } from '../route';
import { fetchArtistPage } from '@/lib/artistPage/fetchArtistPage';
import { artistPage } from '@/test/artistPageFixture';
import { renderArtistShareImage } from '@/server/utils/artistShare/renderArtistShareImage';
import { loadSharePortrait } from '@/server/utils/artistShare/loadSharePortrait';
const id = '00000000-0000-0000-0000-000000000001';
const run = (value = id) => GET(new Request('https://example.com'), { params: Promise.resolve({ id: value }) });
describe('artist share image', () => {
    beforeEach(() => { jest.clearAllMocks(); });
    test('unknown artist is uncached 404', async () => {
        jest.mocked(fetchArtistPage).mockResolvedValue(null);
        expect((await run()).status).toBe(404);
    });
    test('API failure is uncached 503', async () => {
        jest.mocked(fetchArtistPage).mockRejectedValue(new Error('private detail'));
        const res = await run();
        expect(res.status).toBe(503);
        expect(res.headers.get('cache-control')).toBe('no-store');
        expect(await res.text()).not.toContain('private');
    });
    test('passes only public name and normalized image to the renderer', async () => {
        jest.mocked(fetchArtistPage).mockResolvedValue(artistPage({ imageUrl: 'https://i.scdn.co/image/abc' }, { name: 'Dutchyyy' }));
        (loadSharePortrait as jest.Mock).mockResolvedValue('data:image/png;base64,abc');
        expect((await run()).status).toBe(200);
        expect(renderArtistShareImage).toHaveBeenCalledWith('Dutchyyy', 'data:image/png;base64,abc');
        expect(loadSharePortrait).toHaveBeenCalledWith('https://i.scdn.co/image/abc', id, true);
    });
    test.each(['pink', 'logo', 'unexpected'])('keeps the selected design for palette query %s', async query => {
        jest.mocked(fetchArtistPage).mockResolvedValue(artistPage({ imageUrl: null }, { name: 'Artist' }));
        (loadSharePortrait as jest.Mock).mockResolvedValue(null);
        const response = await GET(new Request(`https://example.com?palette=${query}`), { params: Promise.resolve({ id }) });
        expect(response.status).toBe(200);
        expect(renderArtistShareImage).toHaveBeenLastCalledWith('Artist', null);
    });
    test('default card shows no biography', async () => {
        jest.mocked(fetchArtistPage).mockResolvedValue(artistPage({ imageUrl: null }, { name: 'Artist' }));
        (loadSharePortrait as jest.Mock).mockResolvedValue(null);
        const response = await run();
        expect(response.status).toBe(200);
        expect(response.headers.get('cache-control')).toBe('public, max-age=3600, s-maxage=3600');
        expect(renderArtistShareImage).toHaveBeenCalledWith('Artist', null);
    });
    test('retries render failure with a network-independent card', async () => {
        jest.mocked(fetchArtistPage).mockResolvedValue(artistPage({ imageUrl: null }, { name: 'Example' }));
        (loadSharePortrait as jest.Mock).mockResolvedValue(null);
        (renderArtistShareImage as jest.Mock).mockImplementationOnce(() => ({ arrayBuffer: () => Promise.reject(new Error('render')) }));
        expect((await run()).status).toBe(200);
        expect(renderArtistShareImage).toHaveBeenLastCalledWith('this artist', null);
    });
});

describe('preview proposal selection', () => {
    const previous = process.env.VERCEL_ENV;
    afterEach(() => { if (previous === undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV = previous; });
    test.each(['preview', 'production'])('proposals are isolated from %s defaults', async environment => {
        jest.clearAllMocks();
        process.env.VERCEL_ENV = environment;
        jest.mocked(fetchArtistPage).mockResolvedValue(artistPage({ imageUrl: null }, { name: 'Pete Rango', bio: 'Eligible public bio.' }));
        (loadSharePortrait as jest.Mock).mockResolvedValue(null);
        const response = await GET(new Request('https://example.com?layout=editorial&palette=logo&cta=meet'), { params: Promise.resolve({ id }) });
        expect(response.status).toBe(200);
        if (environment === 'preview') {
            expect(response.headers.get('cache-control')).toBe('private, no-store');
            expect(renderArtistShareProposal).toHaveBeenCalledWith('Pete Rango', null, 'Eligible public bio.', 'editorial', 'logo', 'meet');
            expect(renderArtistShareImage).not.toHaveBeenCalled();
        } else {
            expect(renderArtistShareProposal).not.toHaveBeenCalled();
            expect(renderArtistShareImage).toHaveBeenCalledWith('Pete Rango', null);
        }
    });
});
