# Main-only releases

`main` is the sole persistent development branch. Start feature/fix branches from current
`main`, open a PR to `main`, pass `test` and `build`, obtain human review, then squash merge.
Feature branches retain Vercel Preview deployments. A merge is not production approval.

## Release sequence

1. CI tests and builds the merged SHA. Only a push or manual CI run on `main` can release.
2. The `staging-release` job asks Vercel to build that exact Git SHA in the custom `staging`
   environment. It verifies deployment project, source SHA and environment,
   then checks the immutable deployment URL's homepage, plus
   MusicNerdAPI's staging health. It records the deployment ID, SHA, URL
   and Actions run. Vercel assigns `staging.musicnerd.net` when the staging build becomes Ready; CI verifies
   that alias points to the recorded deployment. A staging smoke failure blocks production.
3. `production-release` waits for approval from any one of Carl (`clt`), Pete (`p3t3rango`)
   or Sweetman (`sweetmantech`) in the protected GitHub Environment. Review the
   staging record and feature-specific evidence. This job runs no DDL: a schema change ships
   by merging its [MusicNerdDatabase](https://github.com/xdjs/MusicNerdDatabase) PR, which
   applies it to production and staging, before the Web PR that needs it merges.
4. After approval, recheck the recorded staging deployment and current main SHA. Vercel builds
   a new candidate with **production** configuration from that same SHA. Automatic production
   domain assignment must remain disabled; the script refuses to build if it is enabled.
5. Check the candidate's immutable URL without writes. Recheck main immediately before
   promoting the production candidate. Promotion's successful 201/202 acknowledgement can
   have no response body; accept its HTTP status without parsing JSON. It is not proof that
   promotion has finished. Before recording `assigned`, poll until both the
   project's production target and `musicnerd.net` point to the candidate. Fail on a
   deployment alias error or if they do not agree within 30 checks, two seconds apart.

Staging and production jobs each use a repository-wide concurrency group with cancellation
**disabled**. A remote build can outlive its Actions job, so cancelling an older build is not
used as an ordering guarantee. Before creating and assigning deployments the script rejects
any SHA other than current `main`. An older queued run or delayed approval fails closed;
release the latest passing main run instead. Never manually promote an obsolete candidate.
Only this workflow should assign release aliases; an emergency manual rollback is an explicit
operator action and should be recorded before resuming releases.

A production build is separate from the staging artifact: public variables are baked into
Next.js bundles. Never promote a staging or feature-preview deployment to production.
The remote build uses Vercel's GitHub integration and an explicit `gitSource.sha`; no local
`.next` output, environment export, or secret-bearing artifact crosses environments.

## Configuration and transition gates

Owning tracker: [#1319](https://github.com/xdjs/MusicNerdWeb/issues/1319). Configuration outside
Git is part of the transition; merging the workflow alone does not establish a working release.

- Vercel: production branch `main`, **Auto-assign Custom Production Domains disabled**.
  `vercel.json` disables Git auto-deployment only for main. Keep normal feature previews.
- Custom Vercel environment `staging`: no branch matcher; attach only `staging.musicnerd.net` after
  the initial known-SHA validation. Import Preview variables, then verify DB/storage point to the development
  resources and auth uses the test app/callbacks.
  Inspect credentials privately; record only pass/fail and configuration names in public docs.
  Shared provider keys are not proof of isolated databases/auth. No production DB writes.
- Keep Vercel system environment variables enabled and the Build Command unset or
  `npm run build`.
- The staging domain must have its former `staging` Git-branch assignment removed after a
  known main deployment is healthy. Attach it to the custom `staging` environment, keeping it outside production domain assignment. Test immutable and stable URLs.
- GitHub Environments `staging-release` and `production-release` accept only branch `main`.
  Production lists Carl (`clt`), Pete (`p3t3rango`) and Sweetman (`sweetmantech`) as required
  reviewers. Approval from **any one** is sufficient; GitHub does not require all three.
  The initiator may approve their own run, and admin bypass is disabled. Approval authorizes
  the production-config build and promotion after its checks.
- Each environment contains `VERCEL_TOKEN` and, when deployment protection is enabled,
  `VERCEL_AUTOMATION_BYPASS_SECRET`. Tokens belong in GitHub secrets, never workflow text,
  shell arguments, chat or artifacts. Use the narrowest Vercel scope available. Use a dedicated music-nerd project-scoped token. Such a token
  can carry broader deployment authority than one environment; protected main and reviewed
  workflow changes remain essential. Configure expiration/rotation with the owner.
- Repository variables: `VERCEL_PROJECT_ID`, `VERCEL_ORG_ID`. Set `RELEASES_ENABLED=true`
  only after the API preflight, independently verified resource references
  and staging setup are ready. Until setup passes, CI
  continues but deployment jobs are intentionally skipped.
- Main rules: one approval, dismiss stale reviews, resolve conversations, require GitHub
  Actions `test` and `build` on an up-to-date branch, squash-only merges.
- The repository and live Apps Script transcript publisher now target `main`. Pete recorded
  the live configuration and scan checks in [#1336](https://github.com/xdjs/MusicNerdWeb/issues/1336#issuecomment-5787246527).
  Carl waived new-transcript publication verification for retirement on September 23; a later
  publication failure is handled as a bug. This waiver does not establish successful publication.
- The legacy Git branch `staging` was retired on September 23, 2026; see the archive and recovery
  record below. Historical meeting notes retain their original context.

## Legacy staging branch archive

[Retirement #1337](https://github.com/xdjs/MusicNerdWeb/issues/1337) records the audit and deletion
at 2026-09-23 15:32 UTC. The annotated tag
[`archive/staging-2026-09-23`](https://github.com/xdjs/MusicNerdWeb/tree/archive/staging-2026-09-23)
preserves final staging commit `fe1b4cab0852041ae1c7c7fc40841e0a328ade92` and its history.
Its full tree matched pre-transition main `f3428e08fc1b86c117067e79107e0926c0ac0a20`;
main was `67f7a2cf749881d008b3e42deb2c1fd716dfe0d4` at retirement. The three staging-only
ancestry commits had already been delivered through squash merges: unique ancestry is not
necessarily unreleased work. All eight open PRs targeted main or intentional feature stacks.

The persistent custom staging environment and `staging.musicnerd.net` remain in service,
with branch tracking disabled. Production still requires protected GitHub approval.
Pete's personal workflow walkthrough remains tracked separately in
[#1311](https://github.com/xdjs/MusicNerdWeb/issues/1311); successful pipeline release evidence
is in [#1319](https://github.com/xdjs/MusicNerdWeb/issues/1319).

If an operator explicitly authorizes restoring the retired Git branch, fetch and inspect the
archive first. The final command requires the remote branch to be absent; it refuses to
overwrite a recreated branch. These are recovery instructions, not a routine development step.

```sh
git fetch origin tag archive/staging-2026-09-23
git rev-parse 'refs/tags/archive/staging-2026-09-23^{commit}'
# Expect fe1b4cab0852041ae1c7c7fc40841e0a328ade92 before continuing.
git push --force-with-lease=refs/heads/staging: origin \
  'refs/tags/archive/staging-2026-09-23^{commit}:refs/heads/staging'
```

Restoring this ref does not restore the old deployment configuration or roll production back.
Keep feature work based on main. Preserve existing local worktrees and recover any unfinished
work through reviewed PRs to main.

## Evidence, failure and rollback

### Read-only setup preflight

Before enabling releases, run the **Release preflight** workflow manually on reviewed `main`.
It uses the existing `staging-release` environment secret and refuses other refs/events or
an enabled release switch.

The preflight makes GET requests only. It checks project/custom-environment/domain/alias
contracts using the dedicated project-domains endpoint, and inspects existing deployments
both with and without `withGitRepoInfo=true`. It never reads environment variables.

The first live run on September 22, 2026 confirmed that domain ownership is available from
the project-domains endpoint while the embedded custom-environment domain check failed.

The summary contains only named booleans and existing deployment IDs/SHAs. A false result
blocks readiness; investigate it before enabling releases. Passing proves API read access and
setup, not deployment-write permission or real login. Redirects are rejected.
The release workflow remains separate and production still requires its own approval.

The Actions job summary and `release-<environment>-<run>-<attempt>` artifact contain only
release metadata. Inspect the exact deployment and SHA, not merely a reachable stable alias.
Built-in smoke checks are read-only: the Web candidate's `/` must return 200 with HTML.
The production job repeats this check on the staged deployment before creating its production
candidate, then checks the candidate before promotion. MusicNerdAPI's own health for that environment must report `{"status":"ok"}`
(`https://musicnerd-api-staging.vercel.app/api/health` for staging,
`https://api.musicnerd.net/api/health` for production). The Vercel bypass credential
is sent only to the verified immutable Web hostname, never MusicNerdAPI.
They do **not** establish real login, storage CRUD,
worker behavior, schema compatibility or external integrations. Add feature-specific evidence
before approval; never run fixture-writing production tests as a generic smoke suite.

A failed check before promotion leaves production aliases on the previous release. A promotion
or alias-verification failure is reported without recording `assigned`; domains may already
have moved, so inspect their actual assignments. Never silently roll back. If an operator
interrupts a job after deployment creation, inspect the recorded candidate before retrying;
auto-assignment is disabled, so an orphaned
candidate cannot publish production by itself. Investigate unexpected domain ownership before
continuing. Staging's alias can serve a failed smoke candidate; production remains gated. Serialized staging
jobs prevent older builds completing after newer builds during normal workflow execution.

The first approved release on September 22, 2026 became live but failed while parsing the
empty promotion acknowledgement, leaving its artifact at `validated`. Independent checks
confirmed the new production deployment and healthy URLs. That failure is not a reason to
rerun or roll back the healthy deployment; the response fix is verified through a subsequent
reviewed release. Data-bearing API responses still require valid JSON.
If manually cancelling staging, wait for or cancel its remote Vercel build before starting another run.

Before transition, privately record Vercel settings, domain assignments, approved production
ID/URL/SHA, GitHub rules and old staging SHA. For an authorized production rollback, restore the
previous **production-built** deployment through Vercel rollback; verify health and record the
operator decision. To restore the approved newer production build, use a second Instant Rollback
to select that existing build, then verify domain assignments, health and that automatic domain
assignment remains disabled. Do not use Vercel's Undo Rollback to restore it: that action can
re-enable automatic production domain assignment. Do not restore auto-promotion merely to get a
blocked release through. The [September 23 rollback drill](https://github.com/xdjs/MusicNerdWeb/issues/1310#issuecomment-5798874935)
verified both switches and read-only health on two production-built deployments. It did not test
schema rollback, login, writes, workers or external integrations.

## Local validation

```sh
node --test scripts/release/*.test.mjs
node --test scripts/meeting-transcript-sync/sync.test.cjs
npm run ci
```

Official API contract: [Vercel OpenAPI](https://openapi.vercel.sh/),
[Git deployment controls](https://vercel.com/docs/project-configuration/git-configuration),
[GitHub environment protections](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments).
