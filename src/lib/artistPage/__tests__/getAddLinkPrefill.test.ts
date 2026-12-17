import { getAddLinkPrefill } from '../getAddLinkPrefill';

it.each([
    ['https://open.spotify.com/artist/2TNJWBi73MnkSRkZRPBqSW?si=test', 'https://open.spotify.com/artist/2TNJWBi73MnkSRkZRPBqSW'],
    ['http://deezer.com/us/artist/12345?utm_source=test#tracks', 'https://www.deezer.com/artist/12345'],
])('makes %s canonical', (addLink, expected) => {
    expect(getAddLinkPrefill(addLink)).toBe(expected);
});

it.each([
    [undefined],
    ['https://example.com/artist/123'],
    ['https://open.spotify.com.evil.example/artist/abc'],
    ['https://open.spotify.com/track/123'],
    ['https://www.deezer.com/artist/123/tracks'],
    [['https://open.spotify.com/artist/abc', 'https://www.deezer.com/artist/123']],
])('ignores %j', addLink => {
    expect(getAddLinkPrefill(addLink)).toBeUndefined();
});
