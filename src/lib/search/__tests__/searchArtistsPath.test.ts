import { searchArtistsPath } from '@/lib/search/searchArtistsPath';

describe('searchArtistsPath', () => {
    it('lists artists by name, read-only so typing saves nothing', () => {
        expect(searchArtistsPath('Star Moles & co')).toBe('/api/artists?name=Star+Moles+%26+co&readOnly=true');
    });
});
