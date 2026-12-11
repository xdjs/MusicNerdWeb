import { extractPublisherVideo } from "../extractPublisherVideo";

const page = "https://publisher.example/interviews/cherele";
const video = "https://www.youtube.com/watch?v=G81EtsIxsew";
const other = "https://www.youtube.com/watch?v=abcdefghijk";
const title = "Meet Your Makers: Cherele";
const object = (url: string, contentUrl = video) => ({ "@type": "VideoObject", url, name: title, contentUrl });
const markup = (nodes: unknown[], ids = ["G81EtsIxsew"]) =>
  `<script type="application/ld+json">${JSON.stringify({"@graph": nodes})}</script>` +
  ids.map(id => `<iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0&amp;playsinline=1"></iframe>`).join("");

it("extracts the named primary video, not unrelated links or frames", () => {
  expect(extractPublisherVideo(markup([object(page), object("https://publisher.example/other", other)],
    ["G81EtsIxsew", "abcdefghijk"]), page)).toEqual({url: video, title});
});

it("requires real iframe corroboration and rejects a channel or mismatched publisher page", () => {
  expect(extractPublisherVideo(markup([object(page)],["abcdefghijk"]),page)).toBeUndefined();
  expect(extractPublisherVideo(markup([object(page,"https://www.youtube.com/@publisher")]),page)).toBeUndefined();
  expect(extractPublisherVideo(markup([object("https://elsewhere.example/interviews/cherele")]),page)).toBeUndefined();
  expect(extractPublisherVideo(markup([object(page,"https://www.youtube.com.evil.example/watch?v=G81EtsIxsew")]),page)).toBeUndefined();
});

it("rejects multiple competing primary videos and conflicting IDs", () => {
  expect(extractPublisherVideo(markup([object(page),object(page,other)],["G81EtsIxsew","abcdefghijk"]),page)).toBeUndefined();
  expect(extractPublisherVideo(markup([{...object(page),embedUrl:"https://www.youtube.com/embed/abcdefghijk"}]),page)).toBeUndefined();
});
