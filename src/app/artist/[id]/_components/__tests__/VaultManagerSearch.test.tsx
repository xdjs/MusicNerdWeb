import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { EditModeContext } from '@/app/_components/EditModeContext';
import { searchWebForCallerSources } from '@/lib/source/searchWebForCallerSources';
import type { ArtistVaultSource } from '@/server/db/DbTypes';
import VaultManager from '../VaultManager';

const mockToast = jest.fn();
jest.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: mockToast }) }));
jest.mock('next/navigation', () => ({ useRouter: () => ({ refresh: jest.fn() }) }));
jest.mock('@/lib/source/searchWebForCallerSources', () => ({ searchWebForCallerSources: jest.fn() }));
jest.mock('@/lib/source/requestArtistSources', () => ({ requestArtistSources: jest.fn() }));
jest.mock('@/lib/source/requestVaultUpload', () => ({ requestVaultUpload: jest.fn() }));

function renderEditor(reviewOnly = false) {
  return render(<EditModeContext.Provider value={{ isEditing: true, canEdit: true, toggle: jest.fn() }}>
    <VaultManager artistId="tk" pendingSources={[]} approvedSources={[]} reviewOnly={reviewOnly} />
  </EditModeContext.Provider>);
}

beforeEach(() => jest.clearAllMocks());

it('offers web search without opening file and URL controls and shows a result in review', async () => {
  const source = { id: 'one', url: 'https://www.musicconnection.com/hip-hop-roundtable-2026/',
    title: 'Hip-Hop Roundtable 2026', type: 'interview', status: 'pending' } as ArtistVaultSource;
  jest.mocked(searchWebForCallerSources).mockResolvedValue({ success: true, sources: [source] });
  renderEditor();
  expect(screen.getByText('Add sources', { exact: false }).closest('details')).not.toHaveAttribute('open');
  fireEvent.click(screen.getByRole('button', { name: 'Search web for sources' }));
  expect(await screen.findByText('Pending review (1)')).toBeVisible();
  expect(searchWebForCallerSources).toHaveBeenCalledWith('tk');
});

it('does not offer web search in the Links review surface', () => {
  renderEditor(true);
  expect(screen.queryByRole('button', { name: 'Search web for sources' })).not.toBeInTheDocument();
});

it('reports an interrupted search and makes the button usable again', async () => {
  jest.mocked(searchWebForCallerSources).mockRejectedValue(new Error('Disconnected'));
  renderEditor();
  fireEvent.click(screen.getByRole('button', { name: 'Search web for sources' }));
  await waitFor(() => expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Search failed' })));
  expect(screen.getByRole('button', { name: 'Search web for sources' })).toBeEnabled();
});
