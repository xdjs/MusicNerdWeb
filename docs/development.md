# Development reference

Operating rules live in [AGENTS.md](../AGENTS.md); current work lives in
[MEMORY.md](../MEMORY.md). This is technical reference, not another task list.

## Setup

Use npm, not the historical Bun lockfile. `package.json` declares Node 24.x LTS and npm >=11.10.
The `.nvmrc` pins Node 24.21.0 for development and GitHub Actions; CI installs npm 11.12.1.
With nvm installed, select the project runtime before installing dependencies:

```bash
nvm install
nvm use
npm ci
```

Other version managers should select the version in `.nvmrc`. The `24.x` engine range also
selects Node 24 for Vercel deployments; Vercel manages the patch version. Keep `.nvmrc`,
`package.json`, and the Node type definitions aligned when upgrading the LTS major.

There is currently **no `.env.example`**. Obtain dev credentials through the team's secure
channel and create `.env.local` only if it doesn't exist. Never overwrite another user's env.

| Configuration | Purpose |
| --- | --- |
| `NEXT_PUBLIC_PRIVY_APP_ID` | Real Privy login |
| `AI_GATEWAY_API_KEY` | Only the on-demand eval; see [llm.md](llm.md) |

The app needs no database, storage, Spotify or Apify configuration: MusicNerdAPI holds those.
Do not send production credentials to preview environments.

`npm run dev` serves HTTPS on port 3000; `npm run dev -- --port 3002` selects another port.
Trust the local certificate as needed. Don't run dev and build simultaneously in one worktree:
both write `.next`.

Several pages use `getDevSession()` when no real session exists. In development it may create
a `dev@localhost` admin user. Use a dev database; this fallback is not a login test.

## Architecture and integration map

- **Artist profile:** `src/app/artist/[id]/page.tsx` composes the hero, actions, About,
  links, interview and related sections. Its server components query existing data; client
  islands handle dialogs and interaction. The unreleased Latest experiment and its planned
  read path are in [artist-latest.md](artist-latest.md); that implementation remains local.
  Pending Lore sources are read only after the existing approved-owner/admin check allows
  editing. Visitors, unrelated signed-in users and pending claimants do not wait for this
  private review query. Approved sources remain part of the public page; editors still receive
  both sets with contributor attribution. This removes one unnecessary blocking read from
  [#1261](https://github.com/xdjs/MusicNerdWeb/issues/1261), and is independent of the
  transaction-pool/driver repair shipped in #1523.
- **Data:** every read and write is a MusicNerdAPI endpoint, called from one function per endpoint in
  `src/lib/<domain>/` (`src/lib/artistPage/fetchArtistPage.ts` is the model).
- **Artist search:** `searchForArtistByName` matches both spaced queries and their
  compact form against `artists.lcname`: older records can store `peterango` while
  newer records preserve spaces. Both count as substring matches before fuzzy ranking
  and the ten-result limit, so `pete ra` can return the existing Pete Rango profile.
  The combined search route then applies its existing external-result deduplication.
  This compatibility read changes no stored names, provider identities or artist records;
  the existing indexes and fuzzy fallback remain in use. Regression: issue #1256.
- **Auth:** Privy only. Clients send the Privy access token to MusicNerdAPI, which resolves the
  account. Privy login UI lives under
  `src/app/_components/nav/components/`. Legacy wallets are linked by MusicNerdAPI's `POST /api/auth/link-wallet`
  (`src/lib/account/requestLinkWallet.ts`), which runs `mergeAccounts`;
  inspect account-owned data whenever changing that path.
- **Authorization:** MusicNerdAPI checks the role or the approved claim on every request. The browser
  reads roles from `useMusicNerdUser` only to decide what to show.
- **Shared logic layout:** `src/lib` is shared logic and the MusicNerdAPI calls. Files are grouped by
  domain once a domain has two or more of them (`src/lib/artist/`, `bio/`, `source/`,
  `inprocess/`); a domain with one file stays flat until a second joins it, and there are no
  barrel `index.ts` files. New modules export one function each, named after it, with the
  test beside the folder's other tests (`inprocess/` is the model). Older multi-export modules
  (`artist/artistLatest.ts`, `artist/artistProfileLinks.ts`, `source/sourceAuthority.ts`, the
  `bio/` files) predate that rule and keep their exports until they are next changed; split
  them then, not in a move. Import by `@/lib/<domain>/<module>`.
- **Source-backed research:** since the cutover (#1365), MusicNerdAPI runs every
  `artist_research_jobs` kind (`social_ingest`, `caption_extract`, `lore_refresh`, `source_search`,
  `latest_refresh`) and its cron resumes unwatched work. Update Latest is read and queued by MusicNerdAPI's
  `/api/artist/{id}/latest-refresh` (`src/lib/latest/requestLatestRefresh.ts`, Privy token);
  the browser pumps (`useResearchPump`, `LatestRefreshControl`) post to MusicNerdAPI's
  `/api/research/advance`, "Look again" calls MusicNerdAPI's `/api/artist/{id}/research/refresh`, and the
  build view's "try again" (`useRestartClaimBuild`) posts MusicNerdAPI's `/api/onboarding/{artistId}/build`,
  both with the Privy access token. Claim approval (MusicNerdAPI's `/api/admin/claims/{id}/approve`)
  starts that build on the API; the page never sends onboarding chat turns ([research-view.md](research-view.md)). The base URL is hardcoded in `src/lib/musicNerdApi/const.ts`, chosen by
  `NEXT_PUBLIC_VERCEL_ENV`: production → `api.musicnerd.net`; previews, staging and local →
  `musicnerd-api-staging.vercel.app` (MusicNerdAPI's `staging` environment: `main` on the staging
  database). Promote a production-target build: a promoted preview build still calls staging.
  Model calls run there too. A request finishing is not evidence its background work finished.
- **Catalogs:** MusicNerdAPI reads Spotify and Deezer, including for the add artist page
  (`src/lib/musicPlatform/fetchPlatformArtist.ts`).
- **MCP:** the server runs in MusicNerdAPI at `/mcp` (POST only); see the [MCP guide](https://docs.musicnerd.net/mcp).
- **Admin:** `src/app/admin/` owns the Lore review, Activity, Artist claims, Artist data and People
  surfaces.
  User/artist/UGC relationships and mapping enums are defined by MusicNerdAPI's schema.
- **Rate limiting:** `src/middleware.ts` applies a configurable limit to the two `llms.txt` routes.
  Storage is in-process: cold starts reset it and different workers don't share it.

## Coding and test patterns

Server Components are the default. Add `"use client"` for hooks, event handlers and browser
APIs. Server session reads use `getServerAuthSession()`; client session reads use `useSession()`.
Use `cn()` for conditional Tailwind classes and match the surrounding indentation.

Route params are promises in Next.js 15: await them. Export named HTTP handlers. Routes requiring
fresh request-time data must not accidentally become static. Keep secrets/raw payloads on the
server; send only needed view data across the server/client boundary.

Jest 30 uses JSDOM and React Testing Library. Tests are colocated under `__tests__/` or in
`src/__tests__/`. Inspect `jest.config.ts`, `jest.setup.ts` and a nearby test first:
database, fetch, auth, server actions and AI SDKs have substantial global mocks.
Override only what the scenario needs. Those mocks don't prove grants, live auth or providers.

For API tests, register mocks before importing the route; use resetModules + dynamic import
when module-level initialization needs isolation. Pass promise-shaped route params.
Response polyfills may already be installed; inspect the setup before adding one.

Test both the rule and its real caller. Cover authorization for writes, persistence/invariants
for data changes, and failure/empty states for integrations. The
[regression checklist](rnd/pre-push-checklist.md) records concrete past failures, including
caller wiring, source URL preservation and end-state migration checks.

## Dependency security baseline

Next.js is declared at `^15.5.25` and locked to 15.5.25, which includes the fixes for
[AVIF image optimization RCE](https://github.com/advisories/GHSA-2xp9-vwfh-vxw4) and
[Windows-hosted server RCE](https://github.com/advisories/GHSA-p293-qw3h-jr36).
With the currently locked image library, Next.js passes AVIF inputs through without decoding
or resizing them. Keep these fixes when updating dependencies.
The separate high/moderate findings reported by `npm audit` are not resolved by this patch.

## Verification

`package.json` is the command source of truth:

```bash
npm run type-check
npm run lint
npm run test:ci
npm run build
# Or all four, sequentially:
npm run ci
```

The released `type-check` script runs `tsc --noEmit`. If stale `.next/types` entries refer to
removed routes, regenerate them with `npx next typegen`, then rerun the check. Do not edit
generated definitions. Automatic regeneration in the npm script remains local feature-branch
work and is not included in this documentation release.

Jest runs without credentials (`NODE_ENV=test` has env fallbacks). Coverage remains available
through `test:coverage` and is checked by `test:ci`; no regression suites are removed for speed.
`next lint` currently succeeds with warnings and emits a deprecation notice; warning cleanup
is separate from errors.

A build without an env file needs these two temporary values. They prove compilation, not
working external services; don't write them to `.env.local`:

```bash
NEXT_PUBLIC_SPOTIFY_WEB_CLIENT_ID=stub \
NEXT_PUBLIC_SPOTIFY_WEB_CLIENT_SECRET=stub npm run build
```

For a focused Jest run, use `npm test -- --runTestsByPath <test-file> --runInBand`.
For browser tests install the matching browser once: `npx playwright install chromium`.
`E2E_BASE_URL` targets an existing server; otherwise Playwright starts local HTTPS on port 3001.
Inspect a test's effects before using a live URL: some E2Es create fixtures, claim artists or
write answers. Latest's read-only test is documented [here](artist-latest.md#verification).

The anonymous disconnect/edit checks in `e2e/ugc-auth.spec.ts` target MusicNerdAPI using
the application's URL selector. They send empty bodies without credentials and require
401 plus the authentication error, before any artist mutation. `E2E_BASE_URL` selects
the Web server only; pair an API preview with `NEXT_PUBLIC_MUSICNERD_API_PREVIEW_URL`,
or set `NEXT_PUBLIC_VERCEL_ENV=production` when checking the production API. With neither,
the API target is staging. Run only these safe negative checks with:

```bash
E2E_BASE_URL=https://staging.musicnerd.net npm run test:e2e -- \
  e2e/ugc-auth.spec.ts --grep 'POST MusicNerdAPI'
```

The signed-in UGC test checks that the retired Web disconnect route returns 404; it does
not prove bearer authentication or successful disconnect on MusicNerdAPI. That live
acceptance requires an explicitly approved disposable fixture and remains separate.

`npm run eval` runs an LLM eval suite against real data and spends model tokens; it is not part
of `npm run ci` and runs on demand, from the Evals workflow. See the [evals contract](evals.md).

## CI and release verification

`.github/workflows/ci.yml` runs on main pushes, PRs and manual dispatch. Required `test` runs
TypeScript, lint, Jest with coverage and release/transcript regression tests; `build` compiles
with non-secret stubs. These checks cannot establish live integration behavior.

After both pass on main, the gated release jobs build the exact SHA in custom staging, validate
its immutable URL, and wait for production approval. Production builds the same SHA again with
production configuration before checks and promotion. See [releases](releases.md) for setup,
resource isolation, concurrency, migration approval, evidence and rollback. Feature previews
continue through Vercel Git integration.

The release smoke checks the candidate's homepage and MusicNerdAPI's health. Web has no database.

Check required reviews and checks on the **current head SHA**. For failed checks, read logs
and separate defects from service outages before retrying. After authorized release, verify
the deployment record and smoke for the merged SHA, not a reachable old deployment.

## Database migrations

Migrations live in [xdjs/MusicNerdDatabase](https://github.com/xdjs/MusicNerdDatabase) (#1756):
each PR gets a Supabase preview that replays every migration, and merging applies it to
production and staging. This repo never touches the database; MusicNerdAPI does. See the
[prior RLS incident](db-fixes/2026-07-27-prod-rls-fix.md) for why grants and policies matter.

## Lore explanation and account color

September 14, 2026 — Pete approved the fixed Lore introduction: “Stories, interviews,
and other sources curated by the artist.” It appears under the heading before filters,
including the empty state. The public page no longer reads the generated Lore summary
for this introduction; source cards, moderation and stored summaries remain unchanged.

Login/account controls use `highlightpink` (`#ff75d8`), shared with highlighted homepage
words, including the loading state and a pink hover treatment. The homepage border accent
uses `brandpink` (`#ff9ce3`). Original decision: [#1255](https://github.com/xdjs/MusicNerdWeb/issues/1255).

September 29, 2026 — Pete chose the same `highlightpink` for all solid pink action buttons
([#1394](https://github.com/xdjs/MusicNerdWeb/issues/1394)). Prefer `Button variant="pink"`;
native action controls reuse the token and `button-pink` label/icon color guard. The shared
variant uses 80% hover and 70% active fills and the same focus-ring hue. Its default fill is
opaque, including the floating Ask action. Black labels/icons remain black in both themes.
This is presentation only: routes, persistence, jobs and external-service calls are unchanged.

September 30, 2026 — the approved Claimed status badge also uses the `highlightpink`
token (#1400). The original light-theme black label is superseded by the October 2
status treatment below: the photo hero stays dark in both themes.

## Public artist claim status

An approved artist claim shows the Claimed badge to every visitor, including signed-out
visitors and signed-in users who do not own that claim. It indicates profile management,
not approval of every source or statement. Pending verification remains private to the
requester. Badge visibility never grants editing access; the existing owner/admin guards
remain authoritative. Tracked in #1397.

October 2, 2026 — [#1416](https://github.com/xdjs/MusicNerdWeb/issues/1416): approved
status uses an icon-only `highlightpink` shield with a dark backing at the bottom-right
of the artist image, in both themes and on fallback images. Pete’s preview feedback
replaces the initial labeled badge beside Listen; Pete subsequently clarified
bottom-right rather than the first preview’s top-left placement. The status keeps a 44px minimum
interaction target. Hover, keyboard focus or a tap reveals “This profile has been
claimed by the artist.” Escape, focus leaving the badge or tapping outside dismisses
the explanation. The tooltip is portalled outside the hero so its clipped photo
cannot cut it off.

Unclaimed profiles use a neutral shield with the visible label “Unclaimed” in the
same location, explaining “This profile hasn’t been claimed yet.” The existing
Claim profile action remains beside Listen. A pending claim is not yet approved:
its public status remains Unclaimed while its requester sees the existing private
Pending Verification status. Repositioning a photo temporarily hides the public
badge so it does not obstruct the positioning controls.

The claim status comes with the artist (`GET /api/artist/{id}`), so it is never unknown: if the
request fails, the page shows its error screen. `ArtistProfileContent` passes the approved-claim flag
to `ArtistClaimBadge` in the hero’s status slot. `ClaimButton` retains the separate claim/pending flow
and renders nothing for approved claims. The status interaction never starts a
claim or login. Owner/admin edit checks, routes, persistence, jobs, external
services and migrations are unchanged.

## Claim submission recovery

A saved Instagram link is not required to submit a claim. Claimants send the generated
reference code from their official artist account to `@musicnerdnet`; admins still
verify identity before approving. The dialog has no missing-Instagram warning; its normal
claim and DM instructions apply whether or not a link is saved.

An open page can retain a Server Action ID from an earlier deployment. If Next.js explicitly
rejects that action as unrecognized, the claim dialog replaces Submit Claim with a native
Reload profile link. Reload fetches the current page and action bundle; the claimant must
submit again themselves. Do not automatically replay a claim mutation. Other transport
failures retain the generic error because their persistence outcome may be uncertain.
This recovery does not change claim storage, authentication, approval or notifications.

## Admin claim submission dates

Claim review normalizes PostgreSQL and ISO timestamps before displaying the submission
in the viewer's local timezone. Space or `T` separators, up to six fractional digits,
and `Z`, hour-only or hour/minute numeric offsets are supported. Unzoned database
values retain the existing UTC interpretation. Invalid or missing values display
`Date unavailable` once. Formatting never changes stored dates, claim status, or ownership.

## Admin research attribution

Lore review, contribution review, and artist activity distinguish the recorded actor's
role from the reason work began. Research triggered by `claim_approval` displays
`Research reason: Claim approved` and `Claim approved by {actor}`. Manual source
search remains `Research requested by {actor}`. Direct contributions remain
`Submitted by {contributor}`, and uploads retain uploader attribution. Legacy unknown
origin/actor information stays unknown; missing or unrecorded research reasons use the
neutral `Recorded account` label. This is presentation only: actor IDs, triggers,
submission timestamps, claim records, and research execution are unchanged.

## Dialog theme consistency

Issue #1623: dialog content follows the shared Music Nerd light/dark surface. Use
`text-foreground` for labels and values, `text-muted-foreground` for supporting text
and placeholders, and theme-aware borders and hover fills. Keep inverse text only
on an explicitly dark child surface (such as an artwork overlay). Form dialogs use
`mn-themed-dialog` for the existing input/focus treatment and mobile geometry.
Check expanded examples, validation/status messages, loading and hover states as
well as the initial dialog, at 390px and 832px in both themes. This is presentation
only; authentication, routes, persistence, jobs and external services are unchanged.

`text-destructive` uses `--destructive-text` (red-700 light / red-400 dark),
independent of destructive button backgrounds. The shared FormMessage and
photo/user-name errors therefore keep readable contrast on both dialog surfaces.

## Artist photos

MusicNerdAPI picks the photo for `GET /api/artist/{id}`: the artist's own upload, then Spotify, then
Deezer, reused for a day. This app shows its default picture when there is none.
