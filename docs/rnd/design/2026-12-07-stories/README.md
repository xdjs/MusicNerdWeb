# Music Nerd Stories

December 7, 2026 — accepted by Sweetman for [#1724](https://github.com/xdjs/MusicNerdWeb/issues/1724).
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
- Buttons are the app's own: the pink action button with black text and the secondary button.
- Dark and light: the photo fades into `#160f15` in dark mode, white in light mode.

## Opening and regenerating

- A pink ring on the artist photo, shown only when the artist has stories. Tapping the photo
  opens the first story. Same ring on phone and desktop.
- Desktop: the story is a phone-shaped card centred over the dimmed, blurred artist page,
  with previous/next arrows and ✕.
- The artist's claimant and admins see a regenerate icon in the header's top-right corner.
  While a job runs it shows a spinner; the old stories stay up until the new set replaces them.

## Data

The fields are the Docs page's `Story` object
([MusicNerdDocs#75](https://github.com/xdjs/MusicNerdDocs/pull/75)) and the `artist_stories`
table ([#1734](https://github.com/xdjs/MusicNerdWeb/pull/1734)).

This acceptance covers the design only; it is not evidence of a merge or a production release.
