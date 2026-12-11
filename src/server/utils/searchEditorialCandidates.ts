import type { WebSearchResult } from "@/server/utils/webSearch";

const EDITORIAL_RESULT_LIMIT = 8;

/**
 * A single press/interview search independent of the account and catalog queries.
 * Only return candidate URLs and titles. The caller still fetches and judges
 * every page, so a search hit is not identity evidence or publishing approval.
 */
export async function searchEditorialCandidates(query: string): Promise<WebSearchResult[] | null> {
  const key = process.env.EXA_API_KEY?.trim();
  if (!key) return null;
  try {
    const response = await fetch("https://api.exa.ai/search", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": key },
      body: JSON.stringify({ query, type: "auto", numResults: EDITORIAL_RESULT_LIMIT }),
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) {
      console.warn("[lore editorial search] Exa status:", response.status);
      return null;
    }
    const body: { results?: unknown } = await response.json();
    if (!Array.isArray(body?.results)) return null;
    return body.results.slice(0, EDITORIAL_RESULT_LIMIT).flatMap((row: unknown) => {
      if (!row || typeof row !== "object" || !("url" in row) || !("title" in row)) return [];
      if (typeof row.url !== "string" || typeof row.title !== "string" || !row.title.trim())
        return [];
      try {
        const url = new URL(row.url);
        if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return [];
        return [{ url: row.url, title: row.title, snippet: "" }];
      } catch {
        return [];
      }
    });
  } catch {
    console.warn("[lore editorial search] Exa unavailable");
    return null;
  }
}
