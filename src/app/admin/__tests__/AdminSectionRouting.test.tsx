import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Admin from '../page';
import { useMusicNerdUser } from '@/hooks/useMusicNerdUser';
import { readAdminApi } from '@/lib/admin/readAdminApi';
import { mockMusicNerdUser } from '@/test/__mocks__/useMusicNerdUser';

jest.mock('@/hooks/useMusicNerdUser', () => ({ useMusicNerdUser: jest.fn() }));
jest.mock('@/lib/admin/readAdminApi', () => ({ readAdminApi: jest.fn() }));
jest.mock('@/lib/source/reviewLoreSource', () => ({ reviewLoreSource: jest.fn() }));
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn(), replace: jest.fn() }) }));

const reviews = { status: 'ok', items: [], counts: { links: 0, sources: 0, corrections: 0 }, pendingCounts: { links: 0, sources: 0, corrections: 0 }, total: 0, page: 1, pageSize: 25, filters: { type: 'all', query: '' } };
const activity = { status: 'ok', items: [], total: 0, page: 1, pageSize: 25, filters: { query: '', action: '', eventId: '' } };

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useMusicNerdUser).mockReturnValue({ user: { ...mockMusicNerdUser, isAdmin: true }, status: 'authenticated', isError: false, refetch: jest.fn() });
  jest.mocked(readAdminApi).mockImplementation(async (path: string) => {
    if (path.startsWith('/api/admin/review-queue')) return reviews;
    if (path.startsWith('/api/admin/activity')) return activity;
    return path === '/api/admin/users' ? { status: 'ok', users: [] } : { status: 'ok', claims: [] };
  });
});

const renderPage = async (section: string | string[] | undefined) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{await Admin({ searchParams: Promise.resolve({ section }) })}</QueryClientProvider>);
};

it.each([
  ['claims', 'Artist claims', 'Connect artists with their pages'],
  ['users', 'People', 'The people building Music Nerd'],
  ['activity', 'Activity', 'Who started this work'],
  ['lore', 'Lore review', 'Lore review'],
  ['ugc', 'Lore review', 'Lore review'],
  ['corrections', 'Lore review', 'Lore review'],
  ['unknown', 'Lore review', 'Lore review'],
  ['', 'Lore review', 'Lore review'],
  [undefined, 'Lore review', 'Lore review'],
  [['claims', 'users'], 'Artist claims', 'Connect artists with their pages'],
  [['users', 'claims'], 'People', 'The people building Music Nerd'],
  [[], 'Lore review', 'Lore review'],
])('routes section %j through the page, dashboard and tabs', async (section, label, heading) => {
  const view = await renderPage(section);
  expect(await screen.findByRole('tab', { name: new RegExp(`^${label}`) })).toHaveAttribute('data-state', 'active');
  expect(screen.getByRole('combobox', { name: 'Admin section' })).toHaveTextContent(label);
  expect(screen.getByRole('heading', { name: heading })).toBeVisible();
  // A fresh render models reloading the same URL, without retained tab state.
  view.unmount();
  await renderPage(section);
  expect(await screen.findByRole('tab', { name: new RegExp(`^${label}`) })).toHaveAttribute('data-state', 'active');
});

it.each([['ugc', 'links'], ['corrections', 'corrections']])('reads the review queue with legacy %s filtering', async (section, type) => {
  render(await Admin({ searchParams: Promise.resolve({ section, loreQuery: 'artist', lorePage: '2' }) }), {
    wrapper: ({ children }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>,
  });
  await screen.findByRole('tab', { name: /^Lore review/ });
  expect(readAdminApi).toHaveBeenCalledWith(`/api/admin/review-queue?type=${type}&query=artist&page=2`);
});
