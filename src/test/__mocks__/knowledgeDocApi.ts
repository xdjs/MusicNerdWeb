// @ts-nocheck
/**
 * Stands in for requestMusicNerdApi in KnowledgeSection tests, translating each
 * MusicNerdAPI call back to (artistId, ...args) so each test reads as the action it covers.
 * Use: jest.mock('@/lib/musicNerdApi/requestMusicNerdApi', () => jest.requireActual('@/test/__mocks__/knowledgeDocApi'));
 */
export const getKnowledgeDoc = jest.fn();
export const correctDocClaim = jest.fn();
export const undoDocCorrection = jest.fn();

export function requestMusicNerdApi(path, init = {}) {
    const artistId = path.split('/')[3];
    if (path.endsWith('/knowledge-doc')) return getKnowledgeDoc(artistId);
    if (init.method === 'POST') return correctDocClaim(artistId, init.body.claim, init.body.kind, init.body.correction);
    return undoDocCorrection(artistId, path.split('/').pop());
}
