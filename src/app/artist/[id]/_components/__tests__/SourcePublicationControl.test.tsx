import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import SourcePublicationControl from '../SourcePublicationControl';
import { EditModeContext } from '@/app/_components/EditModeContext';
import { setLoreSourcePublication } from '@/lib/source/setLoreSourcePublication';
import type { ArtistVaultSource } from '@/lib/artistPage/types';
const invalidateQueries = jest.fn();
jest.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({ invalidateQueries }) }));
jest.mock('@/lib/source/setLoreSourcePublication', () => ({ setLoreSourcePublication: jest.fn() }));
const source = { id: 'source', artistId: 'artist', title: 'Document', status: 'approved', publication: 'inherit', updatedAt: '2026-01-01 00:00:00.123456+00' } as ArtistVaultSource;
beforeEach(() => jest.clearAllMocks());
it('requires explicit save and sends original revision without rounding', async () => {
  (setLoreSourcePublication as jest.Mock).mockResolvedValue({success:true});
  render(<SourcePublicationControl source={source} />);
  fireEvent.change(screen.getByRole('combobox'), {target:{value:'public'}});
  expect(setLoreSourcePublication).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button',{name:'Save publication'}));
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('saved'));
  expect(setLoreSourcePublication).toHaveBeenCalledWith('artist', 'source', {publication:'public',expectedUpdatedAt:source.updatedAt});
  // The editor view is read from MusicNerdAPI; re-read it so the next save carries the new revision.
  expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['artistEditor', 'artist'] });
});
it('does not auto-retry an uncertain operation', async () => {
  (setLoreSourcePublication as jest.Mock).mockRejectedValue(new Error('transport'));
  render(<SourcePublicationControl source={source} />);
  fireEvent.change(screen.getByRole('combobox'), {target:{value:'private'}});
  fireEvent.click(screen.getByRole('button',{name:'Save publication'}));
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Reload before trying again'));
  expect(setLoreSourcePublication).toHaveBeenCalledTimes(1);
  expect(invalidateQueries).not.toHaveBeenCalled();
});
it('respects onboarding edit suspension without changing source publication', () => {
  render(<EditModeContext.Provider value={{canEdit:true,isEditing:true,toggle:jest.fn(),editingBlocked:true}}><SourcePublicationControl source={source} /></EditModeContext.Provider>);
  expect(screen.getByRole('combobox')).toBeDisabled();
  expect(screen.getByRole('button')).toBeDisabled();
  expect(setLoreSourcePublication).not.toHaveBeenCalled();
});
it('shows the API refusal and keeps the editor view as read', async () => {
  (setLoreSourcePublication as jest.Mock).mockResolvedValue({success:false,error:'Source changed or is not approved. Reload and try again.'});
  render(<SourcePublicationControl source={source} />);
  fireEvent.change(screen.getByRole('combobox'), {target:{value:'private'}});
  fireEvent.click(screen.getByRole('button',{name:'Save publication'}));
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Source changed or is not approved'));
  expect(invalidateQueries).not.toHaveBeenCalled();
});
