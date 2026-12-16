/** @jest-environment node */
import { drizzle } from 'drizzle-orm/pglite';

jest.mock('@/server/db/drizzle', () => ({ get db() { return database; } }));
const { PGlite } = process.getBuiltinModule('module').createRequire(__filename)('@electric-sql/pglite') as typeof import('@electric-sql/pglite');
const client = new PGlite();
const driver = drizzle(client);
const database = { execute: async (q: Parameters<typeof driver.execute>[0]) => (await driver.execute(q)).rows };
const artist = '00000000-0000-4000-8000-000000000001';
const otherArtist = '00000000-0000-4000-8000-000000000002';
const source = '00000000-0000-4000-8000-000000000003';
let hidden: typeof import('../getHiddenLinkSourceIds').getHiddenLinkSourceIds;

beforeAll(async () => {
  jest.resetModules(); // jest.setup loads a mocked drizzle first
  ({ getHiddenLinkSourceIds: hidden } = await import('../getHiddenLinkSourceIds'));
  await client.exec(`create table artist_activity_events(
    id uuid primary key default gen_random_uuid(), artist_id uuid, action text, source_id uuid, created_at timestamptz)`);
}, 30000);
afterAll(async () => client.close());
beforeEach(async () => { await client.exec('truncate artist_activity_events'); });

const record = (action: string, minute: number, artistId = artist) => client.query(
  'insert into artist_activity_events(artist_id,action,source_id,created_at) values($1,$2,$3,$4)',
  [artistId, action, source, new Date(Date.UTC(2026, 0, 1, 0, minute)).toISOString()]);

it('hides a removed link and shows it again once it is restored or approved', async () => {
  await record('source_approved', 1);
  expect(await hidden(artist)).toEqual([]);
  await record('link_hidden', 2);
  expect(await hidden(artist)).toEqual([source]);
  await record('link_shown', 3);
  expect(await hidden(artist)).toEqual([]);
  await record('link_hidden', 4);
  await record('source_approved', 5);
  expect(await hidden(artist)).toEqual([]);
});

it('ignores unrelated activity and other artists', async () => {
  await record('link_hidden', 1);
  await record('source_edited', 2);
  await record('link_shown', 3, otherArtist);
  expect(await hidden(artist)).toEqual([source]);
  expect(await hidden(otherArtist)).toEqual([]);
});
