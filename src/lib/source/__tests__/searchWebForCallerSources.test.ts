import { searchWebForCallerSources } from '../searchWebForCallerSources';
import { searchWebForSources } from '@/app/actions/dashboardActions';
import { getAccessToken } from '@privy-io/react-auth';
jest.mock('@/app/actions/dashboardActions', () => ({ searchWebForSources: jest.fn() }));
jest.mock('@privy-io/react-auth', () => ({ getAccessToken: jest.fn() }));

it('searches as the holder of the Privy access token', async () => {
  (getAccessToken as jest.Mock).mockResolvedValue('privy-token');
  (searchWebForSources as jest.Mock).mockResolvedValue({ success: true, count: 0 });
  expect(await searchWebForCallerSources('artist')).toEqual({ success: true, count: 0 });
  expect(searchWebForSources).toHaveBeenCalledWith('artist', 'privy-token');
});

it('sends no token when Privy has none, so the server refuses', async () => {
  (getAccessToken as jest.Mock).mockRejectedValue(new Error('signed out'));
  await searchWebForCallerSources('artist');
  expect(searchWebForSources).toHaveBeenCalledWith('artist', null);
});
