# Artist Latest

## Loaded in the browser — December 16, 2026 (#1628)

The artist page no longer reads Latest while it is built. `LatestSection` is a client component: `useArtistLatest` calls MusicNerdAPI's public `GET /api/artist/{id}/latest` after the page loads, and the section says "Loading updates…" until it answers. Web contacts no music provider and reads no database for Latest.

MusicNerdAPI saves releases and moments in the background for artists that have none yet, then checks them again every 7 days. It also returns the source behind each published answer. A source that has not been checked yet shows no warning; one whose last check failed does. The compatibility behaviour described below (the live lookup for `missing` snapshots, the cached catalog for a first failed one, and the Web catalog budget) is deleted.

## Shared stored Latest — October 9, 2026 (#1424, #1472)

Web#1473 and MusicNerdAPI#31 replace the provider read path described in the historical notes below. Web `getArtistLatest` calls the public API `GET /api/artist/{id}/latest`. The API reads eligible stored Instagram posts, published responses and `artist_latest_provider_snapshots`. The API performs no provider fetches, model calls or writes on ordinary reads. Web enriches already-public answer cards with their existing original links and temporarily retains the missing-snapshot compatibility behavior below.

Known connected Spotify/Deezer catalogs and InProcess timelines are collected in bounded `latest_refresh` worker slices. Cards and research use the same saved originals, current connected-account checks and stable revisions. Successful refreshes replace the snapshot, including an empty result; failed refreshes retain the last good snapshot and report incomplete coverage. Date precision is retained; release dates are activity dates, not source publication dates. Saved stale data is usable but must not be described as exhaustive current coverage.

Migration 0045 adds server-only snapshot storage (RLS, SELECT/INSERT/UPDATE for mnweb, no direct public grants). Release order: migration, API deployment, bounded connected-provider bootstrap, then Web deployment. Existing artists need a staged bootstrap; the compatibility reader below prevents their existing release and moment cards disappearing before those snapshots exist. This follow-up remains under preview verification until its PR records production promotion.

### Temporary missing-snapshot compatibility — October 10, 2026 (removed December 16, 2026)

Production has 39,638 artists with a nonempty supported provider connection; 11 have approved claims. A small fixture bootstrap cannot establish full-corpus coverage. When a valid API response explicitly marks a currently connected provider `missing`, Web uses the existing bounded cached catalog/timeline helper for only that provider. Release cards are merged by exact normalized title, original date and release type, retain both listening links, and remain capped at three. Shared cards keep priority. No jobs, model calls, Apify scrapes or database writes are introduced.

There is no fallback for checked-empty, stale existing or disconnected snapshots, missing coverage entries, malformed responses, or API errors. Original coverage and `unavailable` remain unchanged: compatibility display does not pretend the shared API has those originals. These display-only cards are not supplied to public Ask as retained research evidence. The normal compatibility fetch ends independently for each provider once its snapshot exists; the first-failed catalog exception below can still read an existing Web cache. During this transition a cold Web cache for a `missing` snapshot may still contact a catalog or timeline provider; the API's stored-read contract remains unchanged.

### First failed catalog snapshot — #1424 preview change (removed December 16, 2026)

When a currently connected Spotify or Deezer snapshot is explicitly `failed` with
`checkedAt: null`, Web may retain releases from that account's existing catalog cache.
An asynchronous read scope blocks uncached catalog work before budget transactions,
token acquisition or provider HTTP, including stale-cache background revalidation.
Cache misses, invalidation and missing cache context fail closed. Stale reads outside
an App Router request also fail closed. Existing cache survival across builds is best
effort; this does not reconstruct evicted catalogs or create durable API snapshots.

The provider remains failed and its display warning stays visible, even when cached
cards are shown. These Web compatibility cards do not become durable API snapshots
or shared Ask evidence. The existing authenticated interview candidate reader can
reuse recent Latest cards, including these restored cards, under its unchanged date,
source URL and previously offered exclusions; approved Lore rules are unchanged.
Shared cards keep priority with the existing deduplication and three-release cap. A previous successful check
(including checked-empty), an invalid/currently disconnected ID or absent coverage
does not enter this path. In Process behavior is unchanged. No worker, credential,
database schema or production data change is required.

The October 16 decision in #1424 limits any further provider materialization to the approved claimed-artist cohort, with the exact cohort boundary requiring verification. Directory-wide backfill is excluded. Any authorized refresh must be bounded and attributed, preserve account/claim checks, and report failures without clearing healthy data. This cache-read fix runs no provider bootstrap.

## Display recovery and retry — October 14, 2026 (#1424)

The Web reader now reports display availability separately from stored API coverage.
A missing connected provider counts as recovered for display only after its existing
bounded catalog/timeline read succeeds, including a confirmed empty result. Check each
catalog independently: one provider succeeding must not conceal another failing.
Invalid connections, failed snapshots, failed fallback reads and API failures remain
unavailable. Original API coverage and `unavailable` are preserved for research consumers;
display recovery never claims a retained original exists or that results are exhaustive.

When known, the notice names the unavailable provider (for example Spotify).
The private profile offers **Retry updates** for partial failures as well as request
errors, independently of **Load more artists**. Retry re-reads the loaded artist windows
(maximum six artists per request, two at a time), keeps existing cards visible, and is
disabled while a read is running. It creates no jobs, writes, scraping or model calls.
A stored provider failure needs the existing authorized worker refresh to repair it;
repeated page reads do not silently perform that operation.

## September 21 filter alignment (#1309)

Pete requested the same **All · Releases · Socials · Lore** glass slider used on user profiles. The shared `src/components/ArtistUpdateFilter.tsx` supplies both. Socials includes Instagram and In-Process; Lore includes interview answers. Cards retain their original labels and destinations. Keep all four choices visible when there are updates; an empty category displays a short message. The top-level Latest / Links / Lore navigation is unchanged.

## User outcome

### October 1 navigation hierarchy (#1402)

Pete decided to remove category filtering from artist Latest after comparing the
September 30 alternatives. This supersedes the compact-pill proposal and September 21
glass-slider alignment for artist Latest. The top-level Latest / Links / Lore glass
slider remains unchanged. Latest displays every available update in the existing
date-ordered gallery, directly below its heading and refresh control.

`LatestSection` opts out of the existing optional filters in `LatestCards`. User
profiles retain their existing filter controls. No route, query, persistence, job,
service or schema change.

On an artist profile, a visitor can see dated, image-led updates from every category, open a full card, and follow a real source link.
Cards form one horizontal gallery on mobile and desktop, with native touch/trackpad scrolling,
previous/next buttons and arrow-key navigation when the gallery is focused. All selected updates
are in the row; filters reset to the beginning. There is no grid or show-all expansion.

Instagram captions link valid literal `@username` mentions in the gallery and expanded post.
See [Instagram mention links](instagram-mentions.md) for source validation, Ask behavior and
the existing-data audit. Caption links do not trigger the card's separate opener.

### Compact cards, extended gradient when expanded — October 2, 2026 (#1410)

Pete clarified that image-layout improvements apply to the **expanded view**. The October 1
420px cards and separate 220px image area were an implementation scope mistake and are
superseded. Keep the original 300px gallery cards, overlay captions, top category badges and
release artwork placement. Opening a card is how a visitor sees the complete photo and text;
portrait or lengthy content must never stretch the gallery.

Expanded Instagram, answer and In Process images fill the card width at their natural
proportions. Do not limit the image height inside a wider frame: that creates black sidebars
on portraits. Tall images scroll with the expanded content instead of being squeezed down.

A broad gradient begins over the lower part of the **actual image** and reaches black at its
bottom. The text overlaps this fading area and continues onto the same black background.
There is no duplicated/stretched bottom-edge strip, abrupt seam or separate text panel.
Most of the image stays clear above the lower fade; copy must not obscure its middle.
This corrects the rejected `6dde789d` implementation from October 2, which still had
pillarboxing and a visible join despite the earlier verification claim.

Retained thumbnail width/height reserve the initial ratio, including answers linked to the
same retained post. After loading, the image uses its actual proportions; this avoids a tall
4:5 letterbox for landscape In Process images without saved dimensions. Before loading those
images, 4:5 remains the placeholder. Fallback images also use their actual loaded proportions.
Only validated dimensions reach the client, not retention metadata or raw payloads.

The image and text scroll inside a named, focusable region while the close control stays
visible. Keyboard focus enters this region so arrows and Page Down work even when there is
no source link. Full text, mentions and source actions remain reachable. Releases retain
the compact listening-service picker. The close control has a white icon and dark backing
in either theme. Gallery actions retain `highlightpink` (`#FF75D8`); expanded source actions
use the shared `Button variant="pink"` with black labels/icons. Image failures still try the
artist portrait and then the local fallback. Stored URLs, research jobs, refreshes and database
state are unchanged.

This is the artist-profile experiment agreed in [decisions](rnd/decisions.md), not a global
homepage feed. It adds no migration, new credentials or publication action.

## Reference and visual choices

Inspected [MNTv at 446245b](https://github.com/xdjs/MNTv/tree/446245bfc12fab4f3e0eedc67365999e7caa5f1e):
`NuggetCard.tsx`, `companion/CompanionNuggetCard.tsx`, and `useAINuggets.ts`.
Borrowed image-led rounded tiles, translucent category badges, pink accents, brief text and
expanded source-backed detail. Existing Radix Dialog supplies the popup behavior.

MNTv prefers a contextual image, then artist portrait/track art according to topic.
This experiment reuses our stored Instagram image fields and real catalog covers; it does not
copy MNTv's image-research services or generate images. Release artwork is contained rather than
cropped/overlaid, with provider attribution and an outbound listening link.

### Image sourcing audit

The current MNTv `supabase/functions/generate-nuggets/index.ts` obtains images from Exa research
results (`image` / `extras.imageLinks`), filters for the artist, and on its multimodal path lets
Gemini select among downloaded candidates. It avoids duplicate image URLs within a batch,
uses Wikipedia/Commons for contextual fallbacks, and the client finally falls back to Spotify
artist/track artwork. That Exa search explicitly excludes Instagram and Facebook. The old
standalone `nugget-image` function is marked deprecated; it isn't the current path to copy.

MusicNerdWeb's existing `socialIngest.ts` already retains Apify's post-image URLs in `raw`, but
does not download/store those images. On 2026-09-06, all nine sampled own posts had `displayUrl`;
one also had carousel images. The three sampled signed URLs carried expiry values corresponding
to August 23, consistent with the browser failures. Missing extraction isn't the primary gap:
durable media is. [Apify's output](https://apify.com/apify/instagram-scraper) includes image URLs,
carousel children and video media; those URLs alone aren't durable assets.

### Retained thumbnails (September 12 follow-up)

The ingestion path now retains a 640px WebP thumbnail for each own Instagram post in the
existing public `vault-files` bucket. Only Instagram CDN image hosts are accepted; redirects,
unsupported formats, oversized responses and images over 40 megapixels are rejected. Downloads
have a nine-second deadline including upload, and at most three run concurrently.

Content-addressed objects live directly under the artist UUID folder, so retries are immutable
and the existing claim-revocation storage purge includes them. `raw.displayUrl` points to the
retained image for compatibility with deployed Latest readers. `raw._musicnerdThumbnail` records
the original CDN URL, capture time, dimensions and SHA-256. Captions, post dates and original
Instagram post links remain unchanged. The client query still projects only image fields.
Scraper-supplied retention metadata is discarded. If retention fails, the post can still ingest;
the conflict update preserves any previously retained thumbnail. A later ingestion can retry.
Refreshes reuse validated retained metadata read from existing post rows, including images
retained by older jobs or the authorized backfill. They do not upload another copy simply
because a force-refresh has a new job UUID. Replacing an already retained image is a separate
explicit image-repair operation; captions and other post metadata still refresh normally.

The durable research worker collects nine mapped posts per invocation and records its cursor
before continuing. A succeeded dataset ID and its handle are persisted so resumed collection
skips the status poll and cannot starve behind recurring slow Apify responses. Thumbnail I/O finishes before the short ownership-checked database write.
It waits for a full collection budget when a cron invocation has too little time remaining.
No image download, upload or scrape happens on profile reads. Missing/unavailable images retain
the existing portrait fallback. Retention does not add a new schedule or automatically detect
Instagram deletion; source/post removal and storage cleanup remain explicit administrative work.
Research uploads include the job UUID in their filenames. Collection checks job ownership before
uploading; if revocation wins during the downloads, the rejected database write removes all paths
attempted by that job, including uploads whose responses failed. Newer jobs use separate paths.
Abrupt process termination or a failed Storage deletion can still require administrative cleanup;
cleanup failures are reported rather than treated as successful collection.

On September 12, Pete authorized refreshing his existing own posts in Dev and production.
One 244-post Apify run supplied matching post IDs/owners/URLs for both targets. All 244 Dev and
144 production thumbnails were uploaded to their respective storage projects and publicly read
back with matching checksums before image-only database updates. Caption/date hashes were
checked in the update predicates and again after the refresh. No biography, credits or
interview generation ran. This data refresh is live; future-ingestion code follows the normal
staging/release review flow. No database migration or bucket/policy change is required.

## Data path and boundaries

`artist/[id]/page.tsx` → client `LatestSection` → `useArtistLatest` → `GET /api/artist/{id}/latest` →
independent social/interview/catalog/In Process reads → normalized view data → interactive `LatestCards`.

| Card | Data and time | Image and link |
| --- | --- | --- |
| Instagram | Up to nine stored own posts, newest `posted_at` first | Stored display/thumbnail image; original validated Instagram post/Reel URL |
| Interview | Up to six nonempty answers: immediate follow-ups, or onboarding answers after that artist's Publish confirmation; `created_at` is answer/upsert time | Related stored post image when in the selected set; existing question-key source resolver; no invented link |
| Release | Up to three already-released items from a bounded catalog, concurrent known Deezer/Spotify IDs, merging exact title/date/kind matches | Provider cover art and validated album URLs plus matching approved release pages; no name-based artist matching |
| In Process | Up to twelve of the artist's In Process moments (`artists.inprocess`, the bare 0x address), newest `created_at` first; absent when the artist has no link. The card text is the artist's own `metadata.description`, verbatim and trimmed; the media type when they wrote none | Gateway-resolved moment artwork; the moment's page on inprocess.world. Folded in from the standalone Timeline section on 2026-09-14 (issue #1228) |

The release adapter reads at most 50 catalog entries per provider, caches the catalog for
24 hours, and bounds each provider attempt to five seconds. Cache misses share a database-backed
admission limit across app instances: two concurrent slots per provider, each held for at least
two seconds, including failed attempts. Nonblocking transaction advisory locks fail closed
when capacity or the database is unavailable; they do not write artist data or require a new
table. A cold successful fetch therefore takes at least two seconds, while warm catalog reads
skip admission entirely. Time-sensitive release eligibility is still evaluated on each read.
The preview sorts that bounded response;
it does **not** promise a complete discography or the newest item beyond those 50 entries.
Provider year/month date precision is retained; uncertain current-period releases are omitted.
In the mixed gallery, month/year-only dates are placed at the end of their known period
as an editorial ordering rule; their labels retain the original precision.

In Process moments come through `fetchArtistTimeline` (public endpoint, no key, ten-minute cache,
ten-second request bound; failures are logged and never cached). Because that read now sits inside
the Latest Suspense boundary, a cold In Process call delays the whole Latest section by its latency
(3.7 s cold, 1.6 s warm on 2026-09-13) rather than a separate panel. An In Process failure yields no
moment cards and does not raise the partial-failure notice; the other sources render as usual.

Social/interview reads use the existing Drizzle client and `mnweb` role. Only projected image
fields, selected text and source URLs reach the client, never the complete scraped payload.
Partial source failures preserve the other cards and show a notice. An unavailable feed is
distinguished from a genuinely empty one.

**No new backend mutation or worker.** Existing ingest/research jobs populate the social tables;
visiting Latest does not scrape Instagram, enqueue a job, generate an answer or change interview
`sitting`/`offered_at`. Instagram freshness depends on those existing ingestion jobs, not on
an automatic refresh introduced by this feature.

## Known limits and next decisions

- Older posts without retained thumbnails can still have expired Instagram image URLs. They
  need an authorized ingestion or image-only refresh; visiting the profile does not refresh them.
- This section does not refresh Instagram data or implement notification subscriptions.
- These are preview limits, not reasons to silently add new storage, migrations or services.

## Verification

Focused Jest tests cover real artist-page wiring, combined query mapping, raw-data exclusion,
ordering, source validation, provider fallback, empty/partial failures, filtering, dialog
content and image fallbacks. Existing regression suites remain intact.

Read-only browser check against an artist with existing dev activity:

```bash
npx playwright install chromium
LATEST_ARTIST_ID=<existing-artist-uuid> \
E2E_BASE_URL=https://localhost:3002 \
npx playwright test e2e/artist-latest.spec.ts --workers=1
```

Without `LATEST_ARTIST_ID` this live-data test is explicitly skipped. It exercises only the
categories present in the chosen data; select an artist with all three to cover the full flow.
It checks loaded images (which may be fallbacks), source links, popup close, mobile overflow,
single-row desktop layout, arrow/button/trackpad scrolling and filter reset, and writes ignored
screenshots under `test-results/`.

2026-09-06: the dev run exercised all three categories, a real Deezer catalog, stored Instagram
posts and an existing interview answer, on desktop and mobile. The app used the dev database.
No claim, answer, ingest or migration action was triggered by this test.
The existing development session fallback was active, so this is **not** proof of real Privy
login or production anonymous access. Spotify failures/fallbacks are unit-tested, not live-verified.

Full-suite/build results and remaining release status belong in `MEMORY.md`.

### Interview saves (#1290)

The offered interview uses the shared Radix dialog and the dark glass treatment from
Add Artist in both themes. Each successful nonempty answer triggers a client router
refresh: Latest reads the persisted follow-up directly, without waiting for all questions
or an About rebuild. Closing after one save retains that refresh. Pending saves prevent
dismissal and repeated submission; failed requests keep the answer editable for retry.
Skips retain the existing null-answer and sitting semantics. Completion confirms saved
answers without promising an About rebuild succeeded. No schema, jobs, or external-service
changes are required.

### Interview source selection (#1290)

The offered interview favors recent profile activity. It reuses `getArtistLatest`
(including In Process) and approved Lore, excluding interview answers themselves.
Fresh candidates use publication/sharing time for Latest, and addition/update time
for approved Lore: a new archive upload is new context, not a newly published event.
The first-visit window is 90 days; returning sittings use the later of that window
and the last offer watermark. Only stored content and the existing cached In Process
reader are used; opening an interview does not scrape or enqueue research.

Fresh Latest and fresh Lore each receive a slot when a substantive, verified question is available. Remaining slots favor
fresh items. Every third sitting may include one historical post; historical material
also fills gaps when fresh sources are insufficient. Deduplicate source URLs and
already offered question keys before selecting. Existing unfinished sittings keep
stored wording and their original sitting/offered-at identity.

Fresh source material joins the existing question drafting and factual verification
pipeline with explicit authorship and dates. Questions must engage with a concrete
detail in the description, caption, or extracted Lore text, then ask an answerable
follow-up about that detail. A title, platform, date, or generic invitation to explain
the post does not meet this bar. The verifier checks both factual support and this
content requirement. In Process supplies the stored description; images, audio, and
video are not interpreted, so the interviewer must not imply that it inspected them.
Failed or missing drafts are omitted, never replaced with
title-based templates. A sitting with fresh sources can contain fewer than three
questions; release templates and the introductory bank do not pad it. Source URLs come from application data,
never the model. Public Latest source URLs are encoded in stable question keys for
resume after items leave the bounded gallery; Lore keys reference source IDs and resolve
only still-approved public URLs. Uploaded-file paths and signed storage URLs are not
sent to the interview client. New In Process/Latest or approved Lore candidates can
reopen an interview even without a new Instagram post.

> **Decision — 2026-09-16, Pete:** Reading a post’s title and caption/description is
> sufficient for this interview change. The interviewer cannot yet interpret visual
> context in images or video. Visual understanding is explicitly deferred for a
> future product decision and is not a blocker for #1290.

## Manual multi-source refresh — September 29, 2026

The artist/admin **Update Latest** flow is specified in [latest-refresh](latest-refresh.md),
issue #1376. It is collection-only and independent of About/Lore generation. Its
queue migration and API cutover compatibility must be verified before release.

### Opening long source details

Opening a structured Latest citation reads its exact stored revision from the start,
then follows at most four contiguous 12,000-character windows (48,000 characters total).
The display joins only windows with matching source identity, revision, URL, dates and
length. It never changes original text or increases the answer model's reading budget.
Records beyond this display limit retain an original-source link without exposing raw
JSON. Opening details does not start research or write artist data.

### Expanded update contrast — 2026-10-21

Expanded non-release updates use the shared dialog's theme-aware foreground and
muted text colors. Full artwork ends before the content block; captions and titles
never overlap a black fade. This keeps light-mode metadata readable and long titles
clear of artwork while retaining dialog scrolling, source actions and image fallback.
Compact gallery overlays and release/listening dialogs are unchanged.
