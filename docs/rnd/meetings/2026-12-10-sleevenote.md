# SleeveNote × Music Nerd — 2026-12-10

Present: Chris Hipgrave, Pete Rango, Carl Tydingco, and Sweetman.

Source: December 10 partner call, 10 a.m. ET; meeting notes and transcript (team access only). This is a summary, not an API release note.

## The on-device experience

Chris showed a mockup of an optional Music Nerd button beside the current track. It opens a small panel with background on what the listener is hearing. The first thing to test is whether a headline and a short, sourced paragraph work on the device. More detailed layouts, including drill-down headings or swipeable cards, are ideas to compare after the first test.

Carl proposed a QR code in the panel so the listener can open the artist’s Music Nerd profile on a phone without leaving the player screen. Chris will discuss the handoff and layout with Tom. The QR code and how to resolve the profile URL are still open.

## Stories API and offline behavior

Sweetman demonstrated the artist-level Stories API. A saved story includes a headline, body text, source information, and an image. Track and album context and a way for SleeveNote to request generation were discussed as follow-up work, not as features shipped in the call. [Stories tracker](https://github.com/xdjs/MusicNerdWeb/issues/1724)

Because SleeveNote works offline, the prototype needs to test showing stories already saved on the device when the network is unavailable. The cache behavior is still to be worked out.

## Next

- **Music Nerd:** Follow up with a testable Stories API path for SleeveNote and clarify what track and album context it accepts.
- **SleeveNote:** Try the API with several artists, including artists with less published coverage, and feed back what reads well on the device. Compare layouts and the mobile QR handoff; test on a development unit before treating the integration as ready.
