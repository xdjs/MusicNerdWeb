import type { ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useDeleteApiKey } from '../useDeleteApiKey';

const mockDelete = jest.fn();
jest.mock('@/lib/apiKeys/deleteApiKey', () => ({ deleteApiKey: (id: string) => mockDelete(id) }));
const mockToast = jest.fn();
jest.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: mockToast }) }));

const apiKey = { id: 'k1', name: 'Server', createdAt: '2026-12-14T20:00:00.000Z' };
let client: QueryClient;
beforeEach(() => { jest.clearAllMocks(); client = new QueryClient(); });
const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
const mount = () => renderHook(() => useDeleteApiKey(apiKey), { wrapper });

it('asks before deleting, and Keep cancels', () => {
  const { result } = mount();
  expect(result.current.confirming).toBe(false);
  act(() => result.current.ask());
  expect(result.current.confirming).toBe(true);
  act(() => result.current.keep());
  expect(result.current.confirming).toBe(false);
  expect(mockDelete).not.toHaveBeenCalled();
});

it('deletes the key and refreshes the list', async () => {
  mockDelete.mockResolvedValue(undefined);
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  const { result } = mount();
  await act(async () => result.current.remove());
  expect(mockDelete).toHaveBeenCalledWith('k1');
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ['apiKeys'] });
});

it('reports a failed delete', async () => {
  mockDelete.mockRejectedValue(new Error('Not signed in'));
  const { result } = mount();
  await act(async () => result.current.remove());
  expect(mockToast).toHaveBeenCalledWith({ title: 'Could not delete Server', description: 'Not signed in', variant: 'destructive' });
});
