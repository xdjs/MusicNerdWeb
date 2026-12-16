import { fireEvent, render, screen } from '@testing-library/react';
import ApiKeyRow from '../ApiKeyRow';
import { formatShortDate } from '@/lib/oauth/formatShortDate';

const mockHook = { confirming: false, ask: jest.fn(), keep: jest.fn(), remove: jest.fn(), isPending: false };
jest.mock('../useDeleteApiKey', () => ({ useDeleteApiKey: () => mockHook }));

const apiKey = { id: 'k1', name: 'Server', createdAt: '2026-12-14T20:00:00.000Z' };
beforeEach(() => { jest.clearAllMocks(); Object.assign(mockHook, { confirming: false, isPending: false }); });
const mount = () => render(<ul><ApiKeyRow apiKey={apiKey} /></ul>);

it('shows the key by name and creation date, never a value', () => {
  mount();
  expect(screen.getByText('Server')).toBeInTheDocument();
  expect(screen.getByText(`Created ${formatShortDate(apiKey.createdAt)}`)).toBeInTheDocument();
  expect(screen.queryByText(/nerd_sk_/)).not.toBeInTheDocument();
});

it('Delete asks first', () => {
  mount();
  fireEvent.click(screen.getByRole('button', { name: 'Delete Server' }));
  expect(mockHook.ask).toHaveBeenCalled();
});

it('confirming explains, then Keep or Delete', () => {
  mockHook.confirming = true;
  mount();
  expect(screen.getByText('Delete Server? Anything using it stops working at once.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Keep' }));
  expect(mockHook.keep).toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Confirm delete Server' }));
  expect(mockHook.remove).toHaveBeenCalled();
});

it('disables both while deleting', () => {
  Object.assign(mockHook, { confirming: true, isPending: true });
  mount();
  expect(screen.getByRole('button', { name: 'Keep' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Confirm delete Server' })).toBeDisabled();
});
