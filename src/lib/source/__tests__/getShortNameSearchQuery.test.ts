import { getShortNameSearchQuery } from '../getShortNameSearchQuery';

it('uses TK’s matching handle as a search hint for the short display name', () => {
  expect(getShortNameSearchQuery('TK', { instagram: 'tkthelegend', tiktok: '@TKtheLegend' }))
    .toBe('"tkthelegend" music interview');
});

it.each([
  { instagram: 'tkthelegend', tiktok: 'tksomebodyelse' },
  { instagram: 'namesake', tiktok: 'namesake' },
  { instagram: 'tkthelegend" OR "anything', tiktok: 'tkthelegend" OR "anything' },
  { instagram: 'https://instagram.com/tkthelegend', tiktok: 'https://instagram.com/tkthelegend' },
])('does not substitute an uncertain or invalid handle: %j', accounts => {
  expect(getShortNameSearchQuery('TK', accounts)).toBeNull();
});

it('does not alter longer artist-name searches', () => {
  expect(getShortNameSearchQuery('Grimes', { instagram: 'grimesmusic', tiktok: 'grimesmusic' })).toBeNull();
});
