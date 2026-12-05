// @ts-nocheck
/**
 * Stands in for requestMusicNerdApi in tests of the bio version history, routing
 * each MusicNerdAPI call to one mock per action so tests read as the action.
 * Use: jest.mock('@/lib/musicNerdApi/requestMusicNerdApi', () => jest.requireActual('@/test/__mocks__/bioVersionsApi'));
 */
export const getArtistBioVersions = jest.fn().mockResolvedValue({ success: true, versions: [] });
export const pinBioVersion = jest.fn().mockResolvedValue({ success: true });
export const unpinBio = jest.fn().mockResolvedValue({ success: true });
export const deleteBioVersion = jest.fn();

export function requestMusicNerdApi(path, init = {}) {
    if (path.endsWith('/versions')) return getArtistBioVersions(path);
    if (path.endsWith('/pin')) return init.method === 'PUT' ? pinBioVersion(init.body?.versionId, path) : unpinBio(path);
    return deleteBioVersion(path);
}
