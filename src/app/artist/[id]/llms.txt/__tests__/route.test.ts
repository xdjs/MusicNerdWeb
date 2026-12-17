/** @jest-environment node */
import { GET } from '../route';

const ID = '11111111-1111-1111-1111-111111111111';
const originalFetch = global.fetch;
const get = () => GET(new Request(`https://musicnerd.net/artist/${ID}/llms.txt`), { params: Promise.resolve({ id: ID }) });
afterEach(() => { global.fetch = originalFetch; });

it('serves the document to anyone, uncached and indexable', async () => {
    global.fetch = jest.fn().mockResolvedValue(new Response('# Tom Vek\n\nHe self-releases everything[1].'));
    const res = await get();
    expect(res.status).toBe(200);
    expect(await res.text()).toBe('# Tom Vek\n\nHe self-releases everything[1].');
    expect(Object.fromEntries(res.headers)).toMatchObject({
        'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'private, no-store', 'x-robots-tag': 'index, follow',
    });
    expect(fetch).toHaveBeenCalledWith(`https://musicnerd-api-staging.vercel.app/api/artist/${ID}/llms.txt`, expect.objectContaining({ credentials: 'omit', cache: 'no-store' }));
});

it('is a 404, never an empty page, when there is no public document', async () => {
    global.fetch = jest.fn().mockResolvedValue(new Response('Not found\n', { status: 404 }));
    const res = await get();
    expect(res.status).toBe(404);
    expect(res.headers.get('x-robots-tag')).toBeNull();
});

it.each([
    ['refuses', () => Promise.resolve(new Response('', { status: 503 }))],
    ['is unreachable', () => Promise.reject(new Error('network'))],
])('is a 503, not a 404, when the API %s', async (_name, answer) => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    global.fetch = jest.fn().mockImplementation(answer);
    expect((await get()).status).toBe(503);
    log.mockRestore();
});
