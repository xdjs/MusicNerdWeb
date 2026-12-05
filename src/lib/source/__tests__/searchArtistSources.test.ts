import { getAccessToken } from '@privy-io/react-auth';
import { searchArtistSources } from '../searchArtistSources';

jest.mock('@privy-io/react-auth', () => ({ getAccessToken: jest.fn() }));
jest.mock('@/lib/musicNerdApi/musicNerdApiUrl', () => ({ musicNerdApiUrl: (path: string) => `https://api.test${path}` }));

const RID = '0f8fad5b-d9cb-469f-a165-70867728950e';
const SEARCH = `https://api.test/api/artist/a1/research/source-search`;
const reply = (status: number, json: unknown) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(json) });
const state = (phase: string, count = 0) => ({ status: 'ok', jobId: 'j1', requestId: RID, phase, count });
const fetchMock = jest.fn();
const opts = { requestId: RID, pollMs: 0, timeoutMs: 1000 };

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
  jest.mocked(getAccessToken).mockReset().mockResolvedValue('privy-token');
});

it('asks the user to sign in again without a token', async () => {
  jest.mocked(getAccessToken).mockResolvedValue(null);
  expect(await searchArtistSources('a1', opts)).toEqual({ success: false, error: 'Please sign in again.' });
  expect(fetchMock).not.toHaveBeenCalled();
});

it('queues the search, moves it with advance, and polls until done', async () => {
  fetchMock.mockImplementation((url: string, init: RequestInit) => {
    if (url === SEARCH) return reply(200, state('pending'));
    if (url.endsWith('/api/research/advance')) return reply(200, { ran: true });
    const polls = fetchMock.mock.calls.filter(([u]) => u.startsWith(`${SEARCH}?`)).length;
    return reply(200, polls < 2 ? state('running', 1) : state('done', 3));
  });
  expect(await searchArtistSources('a1', opts)).toEqual({ success: true, count: 3 });
  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toBe(SEARCH);
  expect(init).toMatchObject({ method: 'POST', body: JSON.stringify({ requestId: RID }), credentials: 'omit', redirect: 'error' });
  expect(init.headers).toMatchObject({ Authorization: 'Bearer privy-token', 'Content-Type': 'application/json' });
  const advance = fetchMock.mock.calls.find(([u]) => u === 'https://api.test/api/research/advance');
  expect(JSON.parse(advance[1].body)).toEqual({ artistId: 'a1', kinds: ['source_search'] });
  expect(fetchMock).toHaveBeenCalledWith(`${SEARCH}?requestId=${RID}`, expect.objectContaining({ headers: { Authorization: 'Bearer privy-token' } }));
});

it('returns the API error when the search is refused', async () => {
  fetchMock.mockReturnValue(reply(429, { status: 'error', error: 'Sources were searched recently. Try again in 12 minutes.' }));
  expect(await searchArtistSources('a1', opts)).toEqual({ success: false, error: 'Sources were searched recently. Try again in 12 minutes.' });
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it('reports a failed search', async () => {
  fetchMock.mockImplementation((url: string) => reply(200, url === SEARCH || url.includes('advance') ? state('pending') : state('failed')));
  expect(await searchArtistSources('a1', opts)).toEqual({ success: false, error: "The search didn't finish. Please try again later." });
});

it('keeps polling when advance fails, and stops at the timeout', async () => {
  fetchMock.mockImplementation((url: string) => url.includes('advance') ? Promise.reject(new Error('offline')) : reply(200, state('running')));
  expect(await searchArtistSources('a1', { ...opts, timeoutMs: 0 })).toEqual({ success: false, error: 'Still searching. New sources will appear under Pending review.' });
});

it('returns a generic error when the network fails', async () => {
  fetchMock.mockRejectedValue(new Error('offline'));
  expect(await searchArtistSources('a1', opts)).toEqual({ success: false, error: 'Please try again' });
});
