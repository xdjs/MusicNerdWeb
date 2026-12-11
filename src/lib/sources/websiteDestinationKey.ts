/** Normalize website aliases without confusing the homepage with editorial pages. */
export function websiteDestinationKey(raw: string): string | null {
  try {
    const url = new URL(raw);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return null;
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_.+|fbclid|gclid)$/i.test(key)) url.searchParams.delete(key);
    }
    const path = url.pathname.replace(/\/+$/, "");
    return `${url.host.replace(/^www\./, "")}${path}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

export function isSavedWebsiteDestination(url: string, keys?: ReadonlySet<string>): boolean {
  const key = websiteDestinationKey(url);
  return key !== null && (keys?.has(key) ?? false);
}

/** A branded homepage can be suggested (not approved) if it points to an exact
 * account already on the artist record. Linking to an artist does not establish
 * ownership by itself: callers also require first-party domain and page evidence. */
export function corroboratesArtistHomepage(
  url: string,
  outbound: readonly string[],
  artist: Record<string, unknown>,
  provisional?: ReadonlySet<string>,
): boolean {
  try {
    const page = new URL(url);
    if (page.pathname !== "/" || page.hash || websiteDestinationKey(url)?.includes("?"))
      return false;
  } catch {
    return false;
  }
  const platforms: Record<string, (id: string) => string> = {
    spotify: id => `https://open.spotify.com/artist/${id}`,
    deezer: id => `https://www.deezer.com/artist/${id}`,
    instagram: id => `https://www.instagram.com/${id}`,
    bandcamp: id => `https://${id}.bandcamp.com/`,
  };
  const keys = new Set<string>();
  for (const [platform, href] of Object.entries(platforms)) {
    if (provisional?.has(platform)) continue;
    const value = artist[platform];
    if (typeof value !== "string") continue;
    const id = value.trim().replace(/^@/, "");
    if (!/^[a-z0-9_.-]+$/i.test(id)) continue;
    const key = websiteDestinationKey(href(id));
    if (key) keys.add(key);
  }
  return outbound.some(link => isSavedWebsiteDestination(link, keys));
}
