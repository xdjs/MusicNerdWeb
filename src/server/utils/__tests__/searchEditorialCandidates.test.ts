import { afterEach, expect, it, jest } from "@jest/globals";
import { searchEditorialCandidates } from "../searchEditorialCandidates";

const initialKey = process.env.EXA_API_KEY;
const initialFetch = global.fetch;
afterEach(() => {
  if (initialKey === undefined) delete process.env.EXA_API_KEY;
  else process.env.EXA_API_KEY = initialKey;
  global.fetch = initialFetch;
});

it("uses one bounded Exa query and only returns candidate article URLs", async () => {
  process.env.EXA_API_KEY = "test-key";
  const search = jest
    .fn<typeof fetch>()
    .mockResolvedValue(
      { ok: true, json: async () => ({ results: [
          { url: "https://example.org/interview", title: "Interview" },
          { url: "file:///tmp/article", title: "Invalid" },
          { url: "https://example.org/untitled" },
        ] }) } as Response,
    );
  global.fetch = search;
  expect(await searchEditorialCandidates('"A Band" musician interview magazine podcast')).toEqual([
    { url: "https://example.org/interview", title: "Interview", snippet: "" },
  ]);
  expect(search).toHaveBeenCalledTimes(1);
  expect(JSON.parse(String(search.mock.calls[0][1]?.body))).toEqual({
    query: '"A Band" musician interview magazine podcast',
    type: "auto",
    numResults: 8,
  });
});

it("falls back to the caller when Exa is unavailable", async () => {
  const search = jest.fn<typeof fetch>().mockResolvedValue({ ok: false, status: 429 } as Response);
  global.fetch = search;
  delete process.env.EXA_API_KEY;
  expect(await searchEditorialCandidates("interview")).toBeNull();
  expect(search).not.toHaveBeenCalled();
  process.env.EXA_API_KEY = "test-key";
  expect(await searchEditorialCandidates("interview")).toBeNull();
});
