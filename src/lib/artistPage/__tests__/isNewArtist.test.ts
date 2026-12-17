import { isNewArtist } from '../isNewArtist';

const now = Date.parse('2026-12-17T12:00:00Z');
it.each([
    ['2026-12-17 00:00:00+00', true],
    ['2026-12-16 11:00:00+00', false],
    ['2026-12-18 00:00:00+00', false],
    [null, false],
])('%s is new: %s', (createdAt, expected) => {
    expect(isNewArtist(createdAt, now)).toBe(expected);
});
