/** Recognize profile destinations, not ownership or editorial relevance. */
export function isLoreProfileDestination(raw: string): boolean {
  try {
    const url = new URL(raw);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.port)
      return false;
    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    const [first = "", id = ""] = url.pathname.split("/").slice(1, 3);
    const route = first.toLowerCase();
    if (["discogs.com", "www.discogs.com", "m.discogs.com"].includes(host))
      return route === "artist" && /^\d+(?:-|$)/.test(id);
    if (!["youtube.com", "www.youtube.com", "m.youtube.com"].includes(host)) return false;
    return /^@[^/]+$/.test(first) || (["channel", "c", "user"].includes(route) && !!id);
  } catch {
    return false;
  }
}
