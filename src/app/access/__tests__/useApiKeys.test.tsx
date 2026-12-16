import type { ReactNode } from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useApiKeys } from '../useApiKeys';

let mockPrivy = { ready: true, authenticated: true };
jest.mock('@privy-io/react-auth', () => ({ usePrivy: () => mockPrivy }));
const mockFetch = jest.fn();
jest.mock('@/lib/apiKeys/fetchApiKeys', () => ({ fetchApiKeys: () => mockFetch() }));

const keys = [{ id: 'k1', name: 'Server', createdAt: '2026-12-14T20:00:00.000Z' }];
let client: QueryClient;
beforeEach(() => {
  jest.clearAllMocks();
  mockPrivy = { ready: true, authenticated: true };
  mockFetch.mockResolvedValue(keys);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
});
const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;

it("loads the signed-in user's keys", async () => {
  const { result } = renderHook(() => useApiKeys(), { wrapper });
  await waitFor(() => expect(result.current.data).toEqual(keys));
});

it('asks for nothing until Privy is ready and the user is signed in', () => {
  mockPrivy = { ready: true, authenticated: false };
  renderHook(() => useApiKeys(), { wrapper });
  expect(mockFetch).not.toHaveBeenCalled();
});
