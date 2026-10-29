// @ts-nocheck
import { jest } from '@jest/globals';
const auth = { userId: 'owner', expectedClaimId: 'claim-1' };
const claims = () => ({ findFirst: jest.fn().mockResolvedValue({ id: 'claim-1', userId: 'owner' }) });

it('explicit unchanged bio edit prepares current receipts before the no-op return',async()=>{
 jest.resetModules();const {db}=await import('@/server/db/drizzle');
 const url='https://example.com/source';const provenance={version:1,kind:'authored',bioHash:'hash',claimId:'claim-1',sources:[{url}]};
 const execute=jest.fn().mockResolvedValueOnce([]).mockResolvedValueOnce([]).mockResolvedValueOnce([{url_hex:Buffer.from(url).toString('hex')}]);
 const tx={execute,insert:jest.fn(),update:jest.fn(),query:{artistClaims:claims(),artists:{findFirst:jest.fn().mockResolvedValue({bio:'Unchanged'})},artistBioVersions:{findFirst:jest.fn().mockResolvedValue(undefined)},artistBioProvenance:{findFirst:jest.fn().mockResolvedValue({provenance})}}};
 db.transaction=jest.fn(fn=>fn(tx));const {persistArtistBio}=await import('../bioPersistence');
 expect(await persistArtistBio('a1','Unchanged',{ownership:auth})).toBe('Unchanged');expect(execute).toHaveBeenCalledTimes(3);expect(tx.update).not.toHaveBeenCalled();
});
it('explicit pinned unchanged edit prepares both existing manifests without rewriting text',async()=>{
 jest.resetModules();const {db}=await import('@/server/db/drizzle');
 const url='https://example.com/source';const provenance={version:1,kind:'generated',bioHash:'hash',claimId:'claim-1',sources:[{url}]};
 const execute=jest.fn().mockResolvedValueOnce([]).mockResolvedValueOnce([]).mockResolvedValueOnce([{url_hex:Buffer.from(url).toString('hex')}]).mockResolvedValueOnce([]).mockResolvedValueOnce([{url_hex:Buffer.from(url).toString('hex')}]);
 const tx={execute,insert:jest.fn(),update:jest.fn(),query:{artistClaims:claims(),artists:{findFirst:jest.fn().mockResolvedValue({bio:'Pinned'})},artistBioVersions:{findFirst:jest.fn().mockResolvedValue({id:'v1',bioText:'Pinned',isPinned:true})},artistBioProvenance:{findFirst:jest.fn().mockResolvedValue({provenance})},artistBioVersionProvenance:{findFirst:jest.fn().mockResolvedValue({provenance})}}};
 db.transaction=jest.fn(fn=>fn(tx));const {persistArtistBio}=await import('../bioPersistence');
 expect(await persistArtistBio('a1','Pinned',{ownership:auth})).toBe('Pinned');expect(execute).toHaveBeenCalledTimes(5);expect(tx.update).not.toHaveBeenCalled();
});
