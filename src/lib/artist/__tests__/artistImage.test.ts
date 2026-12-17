import { absoluteImageUrl } from '@/lib/artist/absoluteImageUrl';

describe('absoluteImageUrl', () => {
    it('leaves an already-absolute storage URL alone', () => {
        // The bug this guards: prefixing the site origin onto a Supabase Storage
        // URL produced https://musicnerd.nethttps://xyz.supabase.co/...
        const stored = 'https://kyhlkqriyvevjqtufidu.supabase.co/storage/v1/object/public/vault/profile-images/a_1.png';
        expect(absoluteImageUrl(stored)).toBe(stored);
    });

    it('leaves plain http URLs alone too', () => {
        expect(absoluteImageUrl('http://cdn.example/a.png')).toBe('http://cdn.example/a.png');
    });

    it('prefixes the site origin onto a site-relative path', () => {
        expect(absoluteImageUrl('/uploads/a.png')).toBe('https://musicnerd.net/uploads/a.png');
    });

    it('adds the missing slash on a bare relative path', () => {
        expect(absoluteImageUrl('uploads/a.png')).toBe('https://musicnerd.net/uploads/a.png');
    });

    it('accepts a different origin', () => {
        expect(absoluteImageUrl('/a.png', 'https://staging.musicnerd.net')).toBe('https://staging.musicnerd.net/a.png');
    });
});
