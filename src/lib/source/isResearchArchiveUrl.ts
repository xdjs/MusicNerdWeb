/** Explicit tag/category archives are navigation, even if text mentions the artist. */
export function isResearchArchiveUrl(raw: string): boolean {
  try {
    return /(?:^|\/)(?:tag|tags|category|categories)\/[^/]+(?:\/|$)/i.test(new URL(raw).pathname);
  } catch {
    return false;
  }
}
