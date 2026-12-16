// @ts-nocheck
/// <reference types="@testing-library/jest-dom" />
import '@testing-library/jest-dom';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import VaultManager from '@/app/artist/[id]/_components/VaultManager';
import { EditModeContext } from '@/app/_components/EditModeContext';
const mockToast = jest.fn();
jest.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: mockToast }) }));

jest.mock('@privy-io/react-auth', () => ({ getAccessToken: jest.fn().mockResolvedValue('privy-token') }));
jest.mock('@/lib/musicNerdApi/musicNerdApiUrl', () => ({ musicNerdApiUrl: (path: string) => `https://api.test${path}` }));
jest.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: jest.fn() }));
import { trackEvent } from '@/lib/analytics/trackEvent';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: jest.fn() }),
}));

jest.mock('@/lib/source/searchArtistSources', () => ({
  searchArtistSources: jest.fn().mockResolvedValue({ success: true, count: 2 }),
}));
jest.mock('@/lib/source/requestArtistSources', () => ({
  requestArtistSources: jest.fn().mockResolvedValue({ success: true, count: 1 }),
}));
import { requestArtistSources } from '@/lib/source/requestArtistSources';
import { setLoreSourcePublication } from '@/lib/source/setLoreSourcePublication';
jest.mock('@/lib/source/setLoreSourcePublication', () => ({ setLoreSourcePublication: jest.fn() }));
const mockInvalidateQueries = jest.fn();
jest.mock('@tanstack/react-query', () => ({ ...jest.requireActual('@tanstack/react-query'), useQueryClient: () => ({ invalidateQueries: mockInvalidateQueries }) }));
import { searchArtistSources } from '@/lib/source/searchArtistSources';

const pending = [{ id: 'p1', artistId: 'a1', url: 'http://e/1', title: 'Pending One', status: 'pending' }];
const approved = [{ id: 'ap1', artistId: 'a1', url: 'http://e/2', title: 'Approved One', status: 'approved' }];

function renderEditing(isEditing = true, approvedSources = approved) {
  return render(
    <EditModeContext.Provider value={{ isEditing, canEdit: true, toggle: jest.fn() }}>
      <VaultManager artistId="a1" pendingSources={pending} approvedSources={approvedSources} />
    </EditModeContext.Provider>
  );
}

describe('VaultManager', () => {
  beforeEach(() => jest.clearAllMocks());

  it('renders nothing when not editing', () => {
    const { container } = renderEditing(false);
    expect(container).toBeEmptyDOMElement();
  });

  it('lists pending sources and approves one', async () => {
    renderEditing(true);
    expect(screen.getByText('Pending One')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /approve/i }));
    await waitFor(() => expect(requestArtistSources).toHaveBeenCalledWith('a1', { method: 'PATCH', sourceId: 'p1', body: { status: 'approved' } }));
  });

  it('retries completion with the same ticket instead of creating another public object', async () => {
    const originalFetch = global.fetch;
    global.fetch = jest.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ ticket: 'same-ticket', signedUrl: 'https://storage/upload', contentType: 'application/pdf' }) })
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({ ok: false, status: 503, json: async () => ({ error: 'Retry this file', retryCompletion: true }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ source: { id: 'recovered', title: 'Recovered upload', status: 'approved' } }) });
    const { container } = renderEditing(true);
    const input = container.querySelector('input[type="file"]');
    const file = new File(['x'], 'retry.pdf', { type: 'application/pdf' });
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(3));
    await waitFor(() => expect(screen.getByRole('button', { name: /upload file/i })).not.toBeDisabled());
    fireEvent.change(input, { target: { files: [file] } });
    await screen.findByText('Recovered upload');
    expect(global.fetch).toHaveBeenCalledTimes(4);
    const calls = (global.fetch as jest.Mock).mock.calls;
    expect(calls[0][0]).toBe('https://api.test/api/vault/upload/sign');
    expect(calls[0][1].headers.Authorization).toBe('Bearer privy-token');
    expect(calls[1][0]).toBe('https://storage/upload');
    expect(calls[2][0]).toBe('https://api.test/api/vault/upload/complete');
    expect(calls[3][0]).toBe('https://api.test/api/vault/upload/complete');
    expect(calls[3][1].body).toBe(calls[2][1].body);
    // Web's route did not count a retried completion, which may return an already-saved source.
    expect(trackEvent).not.toHaveBeenCalled();
    global.fetch = originalFetch;
  });

  it('upload happy path: uploaded file lands in Approved section, not Pending', async () => {
    const uploadedSource = {
      id: 'up1',
      artistId: 'a1',
      url: 'http://e/up',
      title: 'Uploaded One',
      status: 'approved',
    };

    const originalFetch = global.fetch;
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ status: 'ok', signedUrl: 'https://storage/upload', contentType: 'application/pdf', ticket: 'ticket', source: uploadedSource }),
    });

    const { container } = renderEditing(true);

    const fileInput = container.querySelector('input[type="file"]');
    expect(fileInput).not.toBeNull();

    fireEvent.change(fileInput, {
      target: { files: [new File(['x'], 'up.pdf', { type: 'application/pdf' })] },
    });

    // The uploaded source should appear in the document (in Approved section)
    await screen.findByText('Uploaded One');

    // Confirm it is NOT in the Pending section
    const pendingHeading = screen.getByText(/pending review/i);
    expect(pendingHeading).toBeInTheDocument();
    // The pending section should still only show the original pending source
    expect(screen.getByText('Pending One')).toBeInTheDocument();

    // The Approved heading should be present (matches "Approved (2)")
    expect(screen.getByText(/^approved sources \(\d+\)$/i)).toBeInTheDocument();
    expect(trackEvent).toHaveBeenCalledWith('profile_edit', { action: 'vault_upload', target: 'application/pdf' });
    expect(trackEvent).toHaveBeenCalledTimes(1);

    global.fetch = originalFetch;
  });

  it('removing a destination records a rejection and hides Lore-only controls', async () => {
    render(<EditModeContext.Provider value={{ isEditing: true, canEdit: true, toggle: jest.fn() }}>
      <VaultManager artistId="a1" pendingSources={pending} approvedSources={approved} reviewOnly />
    </EditModeContext.Provider>);
    expect(screen.queryByRole('button', { name: /search web for sources/i })).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/add a source by url/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: /delete/i })[1]);
    await waitFor(() => expect(requestArtistSources).toHaveBeenCalledWith('a1', { method: 'PATCH', sourceId: 'ap1', body: { status: 'rejected' } }));
    expect(requestArtistSources).not.toHaveBeenCalledWith('a1', expect.objectContaining({ method: 'DELETE' }));
    await waitFor(() => expect(screen.queryByText('Approved One')).not.toBeInTheDocument());
  });

  it('delete removes a pending source', async () => {
    renderEditing(true);
    expect(screen.getByText('Pending One')).toBeInTheDocument();

    // The delete button has aria-label="Delete" added to SourceCard
    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
    // Click the first delete button (on the pending source card)
    fireEvent.click(deleteButtons[0]);

    await waitFor(() => expect(requestArtistSources).toHaveBeenCalledWith('a1', { method: 'DELETE', sourceId: 'p1' }));
  });

  it('web search: runs the API search and re-reads the editor sources, no refresh prompt', async () => {
    searchArtistSources.mockResolvedValueOnce({ success: true, count: 1 });
    renderEditing(true);
    fireEvent.click(screen.getByRole('button', { name: /search web for sources/i }));
    await waitFor(() => expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: ['artistEditor', 'a1'] }));
    expect(searchArtistSources).toHaveBeenCalledWith('a1');
    expect(screen.queryByText(/refresh to review/i)).not.toBeInTheDocument();
  });

  it('web search: nothing found leaves the editor sources alone', async () => {
    searchArtistSources.mockResolvedValueOnce({ success: true, count: 0 });
    renderEditing(true);
    fireEvent.click(screen.getByRole('button', { name: /search web for sources/i }));
    await waitFor(() => expect(searchArtistSources).toHaveBeenCalled());
    expect(mockInvalidateQueries).not.toHaveBeenCalledWith({ queryKey: ['artistEditor', 'a1'] });
  });

  it('add-by-URL: typing a URL and clicking Add POSTs the source', async () => {
    renderEditing(true);

    const input = screen.getByPlaceholderText(/add a source by url/i);
    fireEvent.change(input, { target: { value: 'https://pitchfork.com/x' } });
    fireEvent.click(screen.getByRole('button', { name: /^add$/i }));

    await waitFor(() => expect(requestArtistSources).toHaveBeenCalledWith('a1', { method: 'POST', body: { url: 'https://pitchfork.com/x' } }));
  });

  it.each(['approved', 'pending'])('places a new URL in the returned %s list immediately', async status => {
    requestArtistSources.mockResolvedValueOnce({ success: true, source: {
      id: 'new-source', artistId: 'a1', url: 'https://example.com/interview', title: 'New Interview', status,
    } });
    renderEditing(true);
    fireEvent.change(screen.getByPlaceholderText(/add a source by url/i), { target: { value: 'https://example.com/interview' } });
    fireEvent.click(screen.getByRole('button', { name: /^add$/i }));
    await screen.findByText('New Interview');
    expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({
      description: status === 'approved' ? 'Added to Lore.' : 'Added to pending review.',
    }));
    expect(screen.getByText(status === 'approved' ? 'Approved sources (2)' : 'Pending review (2)')).toBeInTheDocument();
  });

  it('bulk delete: selecting an approved source and deleting DELETEs the selection', async () => {
    renderEditing(true);

    // Select-all checkbox is the first checkbox; the per-card checkbox is the source's.
    const checkboxes = screen.getAllByRole('checkbox');
    // Last checkbox is the approved source card's select checkbox.
    fireEvent.click(checkboxes[checkboxes.length - 1]);

    fireEvent.click(screen.getByRole('button', { name: /delete 1 selected/i }));

    await waitFor(() => expect(requestArtistSources).toHaveBeenCalledWith('a1', { method: 'DELETE', body: { sourceIds: ['ap1'] } }));
  });

  it('type filter: clicking a type chip hides non-matching approved sources', () => {
    const approvedTyped = [
      { id: 'ap1', artistId: 'a1', url: 'http://e/2', title: 'Article Source', status: 'approved', type: 'article' },
      { id: 'ap2', artistId: 'a1', url: 'http://e/3', title: 'Review Source', status: 'approved', type: 'review' },
    ];
    renderEditing(true, approvedTyped);

    expect(screen.getByText('Article Source')).toBeInTheDocument();
    expect(screen.getByText('Review Source')).toBeInTheDocument();

    // Click the "review" chip (chips render as "review (1)").
    fireEvent.click(screen.getByRole('button', { name: /^review \(\d+\)$/i }));

    expect(screen.getByText('Review Source')).toBeInTheDocument();
    expect(screen.queryByText('Article Source')).not.toBeInTheDocument();
  });
});

it('retains contributor attribution through approval and receives refreshed display names', async () => {
  const entry = { ...pending[0], origin: 'submission', contributorName: 'First name', createdAt: '2026-09-29T13:15:00Z' };
  const view = (name: string) => <EditModeContext.Provider value={{ isEditing: true, canEdit: true, toggle: jest.fn() }}>
    <VaultManager artistId="a1" pendingSources={[{ ...entry, contributorName: name }]} approvedSources={[]} />
  </EditModeContext.Provider>;
  const { rerender } = render(view('First name'));
  expect(screen.getByText('Suggested by First name')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /^Approve$/i }));
  await waitFor(() => expect(screen.queryByRole('button', { name: /^Approve$/i })).not.toBeInTheDocument());
  expect(screen.getByText('Suggested by First name')).toBeInTheDocument();
  rerender(view('Updated name'));
  expect(screen.getByText('Suggested by Updated name')).toBeInTheDocument();
});

it('bounds long Lore lists and resets the page when searching', () => {
  renderEditing(true, Array.from({length:13},(_,i)=>({...approved[0],id:`source-${i}`,title:`Saved article ${i}`})));
  expect(screen.getByText('Saved article 4')).toBeVisible();
  expect(screen.queryByText('Saved article 5')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Next source page'}));
  expect(screen.getByText('Saved article 5')).toBeVisible();
  fireEvent.change(screen.getByRole('textbox',{name:'Search saved sources'}),{target:{value:'article 12'}});
  expect(screen.getByText('Saved article 12')).toBeVisible();
  expect(screen.getByRole('button',{name:'Previous source page'})).toBeDisabled();
  expect(screen.getByRole('button',{name:'Next source page'})).toBeDisabled();
});


it.each(['inherit', 'private'])('uses refreshed publication and exact revision for the next %s decision', async nextPublication => {
  jest.clearAllMocks();
  setLoreSourcePublication.mockResolvedValue({ success: true });
  const original = { ...approved[0], publication: 'inherit', updatedAt: '2026-11-11 00:00:00.123456+00' };
  const revised = { ...original, publication: 'public', updatedAt: '2026-11-11 00:00:01.654321+00' };
  const view = source => <EditModeContext.Provider value={{ isEditing: true, canEdit: true, toggle: jest.fn() }}>
    <VaultManager artistId="a1" pendingSources={[]} approvedSources={[source]} canPublishSources />
  </EditModeContext.Provider>;
  const { rerender } = render(view(original));
  fireEvent.change(screen.getByPlaceholderText(/add a source by url/i), { target: { value: 'https://example.com/unsaved' } });
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'public' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save publication' }));
  await waitFor(() => expect(setLoreSourcePublication).toHaveBeenCalledWith('a1', 'ap1', { publication: 'public', expectedUpdatedAt: original.updatedAt }));
  await screen.findByText('Publication decision saved.');
  rerender(view(revised));
  fireEvent.change(screen.getByRole('combobox'), { target: { value: nextPublication } });
  expect(screen.getByRole('button', { name: 'Save publication' })).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: 'Save publication' }));
  await waitFor(() => expect(setLoreSourcePublication).toHaveBeenLastCalledWith('a1', 'ap1', { publication: nextPublication, expectedUpdatedAt: revised.updatedAt }));
  expect(setLoreSourcePublication).toHaveBeenCalledTimes(2);
  expect(screen.getByPlaceholderText(/add a source by url/i)).toHaveValue('https://example.com/unsaved');
});


it('refreshes a changed revision even when publication stays public', async () => {
  jest.clearAllMocks();
  setLoreSourcePublication.mockResolvedValue({ success: true });
  const original = { ...approved[0], publication: 'public', updatedAt: '2026-11-11 00:00:00.123456+00' };
  const revised = { ...original, updatedAt: '2026-11-11 00:00:01.654321+00' };
  const view = source => <EditModeContext.Provider value={{ isEditing: true, canEdit: true, toggle: jest.fn() }}>
    <VaultManager artistId="a1" pendingSources={[]} approvedSources={[source]} canPublishSources />
  </EditModeContext.Provider>;
  const { rerender } = render(view(original));
  rerender(view(revised));
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'private' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save publication' }));
  await waitFor(() => expect(setLoreSourcePublication).toHaveBeenCalledWith('a1', 'ap1', { publication: 'private', expectedUpdatedAt: revised.updatedAt }));
});

it('directs an artist who pastes a channel to Links without making a Lore write', () => {
  jest.clearAllMocks();
  renderEditing(true);
  fireEvent.change(screen.getByPlaceholderText(/add a source by url/i), { target: { value: 'https://m.youtube.com/@example-band/about' } });
  fireEvent.click(screen.getByRole('button', { name: /^add$/i }));
  expect(requestArtistSources).not.toHaveBeenCalled();
  expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Profile pages belong in Links' }));
});
