# Music Nerd Stories

December 7, 2026 — accepted by Sweetman for [#1724](https://github.com/xdjs/MusicNerdWeb/issues/1724).
December 8, 2026 — opening and regenerating revised at the stand-up and accepted by Pete.
December 10, 2026 — stories are only ever generated and added, never replaced; "regenerate" is renamed "generate"; there are no sets, just one list per artist that grows with every generation (Sweetman, from Pete's feedback on the 2026-12-10 call).
The canvas is the Claude design "Music Nerd Stories", page "Pete's carousel".

## Direction

Stories are Music Nerd TV's nuggets, served by MusicNerdAPI, drawn in the style of Pete's
carousel. Content follows TV's Curious voice: up to two artist stories, up to two discovery
stories ("play this next", with a named connection), then a support story when the artist has a
support link (`urlmap.is_monetized`). Every artist and discovery story cites a source.
C.Y.'s 2018 Crush.fm mockups were studied first and set aside for this look.

## Story screen

- Full-screen photo of the specific thing the story names, fading into the background.
- Headline in San Francisco bold (the system font, tight tracking), chosen by Pete and
  Sweetman over Anton and KoHo. One or two sentences of body text in the system font.
- Optional label above the headline in Menlo, pink `#ff75d8` in dark mode and `#b02a7c`
  in light mode (`#ff75d8` is too faint on white).
- Progress bars, the pink glasses mark, a close ✕, and tap left/right to move.
- A refresh keeps the current story and its six-second timer. If that story disappears,
  show the story at its old position (or the last one left) for a fresh six seconds.
  Emptying the list closes the viewer. Reopening starts at the newest story.
- Keep the bars legible over both dark and light photos. On short screens the photo
  fades out above the label so the text stays on the card surface.
- For long lists, show up to 15 progress bars at a time with the position and total beside
  them. Tap, arrows and timed playback continue through the full list the page selected.
- Buttons are the app's own: the pink action button with black text and the secondary button.
- Dark and light: the photo fades into `#160f15` in dark mode, white in light mode.

## Opening and generating

- The artist page keeps its live header: the full-width photo with the name and About over
  it. No ring, and no header redesign for stories (Pete and Sweetman, 2026-12-08).
- One story button, beside the claimed badge at the end of the Listen row, does everything:
  - ⚡ (Lucide `Zap`): tap opens the first story. Not a play button; the profile already has Listen.
  - Right-click, or press and hold on mobile: a menu with **Generate stories**, for the
    artist's claimant and admins only.
  - While stories are being generated, a pink arc spins around the button; tapping still opens the
    current stories until the new ones are added.
  - `+` when there are no stories, shown only to the claimant and admins; tap makes the first stories.
  - No stories and not the claimant or an admin: no button.
- Desktop: the story is a phone-shaped card centred over the dimmed, blurred artist page,
  with previous/next arrows and ✕. TV's pink outline is on the card.
- Each generation adds up to five stories; earlier ones are kept. The artist page shows every
  story, newest first, then one support card (the newest) last, so every fact stays reachable
  (Pete, 2026-12-18, [#1724](https://github.com/xdjs/MusicNerdWeb/issues/1724)). A prototype:
  not on every profile, no backfill.

## Data

The fields are the Docs page's `Story` object
([MusicNerdDocs#75](https://github.com/xdjs/MusicNerdDocs/pull/75)) and the `artist_stories`
table ([#1734](https://github.com/xdjs/MusicNerdWeb/pull/1734)).

This acceptance covers the design only; it is not evidence of a merge or a production release.
