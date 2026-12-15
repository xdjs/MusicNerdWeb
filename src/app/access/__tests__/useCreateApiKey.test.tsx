import type { ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useCreateApiKey } from '../useCreateApiKey';

const mockCreate = jest.fn();
jest.mock('@/lib/apiKeys/createApiKey', () => ({ createApiKey: (name: string) => mockCreate(name) }));
const mockToast = jest.fn();
jest.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: mockToast }) }));

const made = { key: 'nerd_sk_x', apiKey: { id: 'k1', name: 'Server', createdAt: '2026-12-14T20:00:00.000Z' } };
let client: QueryClient;
beforeEach(() => { jest.clearAllMocks(); client = new QueryClient(); });
const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
const mount = () => renderHook(() => useCreateApiKey(), { wrapper });

it('can create only once a name is typed', () => {
  const { result } = mount();
  expect(result.current.canCreate).toBe(false);
  act(() => result.current.setName('   '));
  expect(result.current.canCreate).toBe(false);
  act(() => result.current.setName('Server'));
  expect(result.current.canCreate).toBe(true);
});

it('creates the key with the trimmed name, shows it, clears the name and refreshes the list', async () => {
  mockCreate.mockResolvedValue(made);
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  const { result } = mount();
  act(() => result.current.setName('  Server  '));
  await act(async () => result.current.create());
  expect(mockCreate).toHaveBeenCalledWith('Server');
  expect(result.current.created).toEqual(made);
  expect(result.current.name).toBe('');
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ['apiKeys'] });
  act(() => result.current.dismiss());
  expect(result.current.created).toBeNull();
});

it('reports a failed create and keeps the name', async () => {
  mockCreate.mockRejectedValue(new Error('Not signed in'));
  const { result } = mount();
  act(() => result.current.setName('Server'));
  await act(async () => result.current.create());
  expect(mockToast).toHaveBeenCalledWith({ title: 'Could not create the API key', description: 'Not signed in', variant: 'destructive' });
  expect(result.current.created).toBeNull();
  expect(result.current.name).toBe('Server');
});
