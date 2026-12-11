import { getShortNameSearchHandle } from '../getShortNameSearchHandle';

it('uses TK’s matching handle as a search hint for the short display name', () => {
  expect(getShortNameSearchHandle('TK', { instagram: 'tkthelegend', tiktok: '@TKtheLegend' }))
    .toBe('tkthelegend');
});

it.each([
  { instagram: 'tkthelegend', tiktok: 'tksomebodyelse' },
  { instagram: 'namesake', tiktok: 'namesake' },
  { instagram: 'tkthelegend" OR "anything', tiktok: 'tkthelegend" OR "anything' },
  { instagram: 'https://instagram.com/tkthelegend', tiktok: 'https://instagram.com/tkthelegend' },
])('does not substitute an uncertain or invalid handle: %j', accounts => {
  expect(getShortNameSearchHandle('TK', accounts)).toBeNull();
});

it('does not alter longer artist-name searches', () => {
  expect(getShortNameSearchHandle('Grimes', { instagram: 'grimesmusic', tiktok: 'grimesmusic' })).toBeNull();
});
