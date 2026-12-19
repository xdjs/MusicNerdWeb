/// <reference types="@testing-library/jest-dom" />
import '@testing-library/jest-dom';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AddArtistData from '@/app/artist/[id]/_components/AddArtistData';
import { useMusicNerdUser } from '@/hooks/useMusicNerdUser';
import { LINK_TWITTER_INVALID } from '@/lib/linkSubmissionMessages';
import { requestArtistLinkSuggestion } from '@/lib/artistLinks/requestArtistLinkSuggestion';

jest.mock('@/lib/artistLinks/requestArtistLinkSuggestion', () => ({ requestArtistLinkSuggestion: jest.fn() }));
const mockTrackEvent = jest.fn();
jest.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: (...a: unknown[]) => mockTrackEvent(...a) }));
jest.mock('@/lib/musicNerdApi/musicNerdApiUrl', () => ({ musicNerdApiUrl: (path: string) => `https://api-preview.test${path}` }));

const URL = 'https://x.com/nobody_here';
const originalFetch = global.fetch;

async function submitXLink(valid: boolean) {
  (useMusicNerdUser as jest.Mock).mockReturnValue({ user: { id: 'u1' }, status: 'authenticated' });
  global.fetch = jest.fn(async (input: string) => ({
    ok: true,
    json: async () => input.endsWith('/api/platformRegexes')
      ? { status: 'ok', regexes: [{ siteName: 'x', regex: '^https://x\\.com/.+$' }] }
      : { status: 'ok', valid },
  })) as unknown as typeof fetch;
  render(<AddArtistData artist={{ id: 'a1', name: 'Test Artist' } as never} isOpenOnLoad={false} />);
  fireEvent.click(screen.getByRole('button', { name: 'Add a link for Test Artist' }));
  fireEvent.change(screen.getByRole('textbox'), { target: { value: URL } });
  await waitFor(() => expect(screen.getByRole('button', { name: 'Submit' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
}

describe('AddArtistData with an X link', () => {
  beforeEach(() => jest.clearAllMocks());
  afterEach(() => { global.fetch = originalFetch; });

  it('rejects an account MusicNerdAPI says is missing, without calling X from the browser', async () => {
    await submitXLink(false);
    expect(await screen.findByText(LINK_TWITTER_INVALID)).toBeInTheDocument();
    expect(mockTrackEvent).toHaveBeenCalledWith('add_link_submit', { platform: 'x', result: 'invalid' });
    expect((fetch as jest.Mock).mock.calls.map(([url]) => url)).toEqual([
      'https://api-preview.test/api/platformRegexes', 'https://api-preview.test/api/validateLink',
    ]);
    expect(requestArtistLinkSuggestion).not.toHaveBeenCalled();
  });

  it('submits an account MusicNerdAPI says exists', async () => {
    (requestArtistLinkSuggestion as jest.Mock).mockResolvedValue({ status: 'success', siteName: 'x' });
    await submitXLink(true);
    await waitFor(() => expect(requestArtistLinkSuggestion).toHaveBeenCalledWith('a1', URL));
  });
});
