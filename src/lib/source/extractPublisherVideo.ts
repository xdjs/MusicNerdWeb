export type PublisherVideo = { url: string; title: string };

const YOUTUBE = new Set(["youtube.com", "www.youtube.com", "m.youtube.com"]);
const PRIVACY_EMBED = new Set(["youtube-nocookie.com", "www.youtube-nocookie.com"]);
const ID = /^[A-Za-z0-9_-]{11}$/;

function videoId(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  try {
    const u = new URL(raw.replace(/&amp;/gi, "&"));
    if (u.protocol !== "https:" || u.port || u.username || u.password) return null;
    const parts = u.pathname.split("/");
    const ids = u.searchParams.getAll("v");
    const id =
      YOUTUBE.has(u.hostname) && u.pathname === "/watch" && ids.length === 1
        ? ids[0]
        : (YOUTUBE.has(u.hostname) || PRIVACY_EMBED.has(u.hostname)) &&
            parts[1] === "embed" && parts.length === 3
          ? parts[2]
          : null;
    return id && ID.test(id) ? id : null;
  } catch {
    return null;
  }
}

function pageKey(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  try {
    const u = new URL(raw);
    if (!["https:", "http:"].includes(u.protocol) || u.username || u.password) return null;
    return u.origin + u.pathname.replace(/\/+$/, "") + u.search;
  } catch {
    return null;
  }
}

/**
 * A bounded, deliberately conservative read of public publisher metadata.
 * The VideoObject must name this exact publisher page and match an iframe on
 * it. Ambiguous pages (multiple primary videos), channels, related links, and
 * malformed metadata do not yield a lead. No transcript or video is fetched.
 */
export function extractPublisherVideo(html: string, url: string): PublisherVideo | undefined {
  const key = pageKey(url);
  if (!key || YOUTUBE.has(new URL(url).hostname)) return;
  const embedded = new Set<string>();
  for (const frame of html.matchAll(/<iframe\b[^>]*>/gi)) {
    const id = videoId(frame[0].match(/\s(?:src|data-src)=["']([^"']+)["']/i)?.[1]);
    if (id) embedded.add(id);
    if (embedded.size > 12) return;
  }
  if (!embedded.size) return;
  const matches = new Map<string, string>();
  let scriptCount = 0;
  for (const script of html.matchAll(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    if (++scriptCount > 12) return;
    if (script[1].length > 150_000) continue;
    let data: unknown;
    try {
      data = JSON.parse(script[1]);
    } catch {
      continue;
    }
    const stack = [data];
    for (let visited = 0; visited < 80 && stack.length; visited++) {
      const node = stack.pop();
      if (Array.isArray(node)) {
        stack.push(...node.slice(0, 24));
        continue;
      }
      if (!node || typeof node !== "object") continue;
      const value = node as Record<string, unknown>;
      for (const field of ["@graph", "video", "mainEntity", "associatedMedia"])
        if (value[field]) stack.push(value[field]);
      const types = Array.isArray(value["@type"]) ? value["@type"] : [value["@type"]];
      if (!types.includes("VideoObject") || pageKey(value.url) !== key) continue;
      const content = videoId(value.contentUrl);
      const embed = videoId(value.embedUrl);
      const id = content ?? embed;
      if (!id || (content && embed && content !== embed) || !embedded.has(id)) continue;
      if (typeof value.name !== "string" || !value.name.trim()) continue;
      matches.set(id, value.name.trim().slice(0, 200));
      if (matches.size > 1) return;
    }
    if (stack.length) return;
  }
  const match = [...matches][0];
  return match ? { url: `https://www.youtube.com/watch?v=${match[0]}`, title: match[1] } : undefined;
}
