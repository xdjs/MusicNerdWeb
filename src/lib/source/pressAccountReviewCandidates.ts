import { parseMusicDestination } from "@/lib/musicLinks/parseMusicDestination";

/** A page with the exact saved catalog ID can offer social leads, never prove ownership. */
export function pressAccountReviewCandidates(
  urls: string[],
  artist: Record<string, unknown>,
): { site: "instagram" | "tiktok" | "x"; id: string; url: string }[] {
  const supportsArtist = urls.some(url => {
    const target = parseMusicDestination(url);
    return (
      target?.kind === "artist" &&
      (target.platform === "spotify" || target.platform === "deezer") &&
      artist[target.platform] === target.id
    );
  });
  if (!supportsArtist) return [];
  const leads = urls.flatMap(url => {
    try {
      const u = new URL(url);
      if (u.protocol !== "https:" || u.username || u.password || u.port) return [];
      const host = u.hostname.replace(/^www\./, "");
      const site: "instagram" | "tiktok" | "x" | null =
        host === "instagram.com"
          ? "instagram"
          : host === "tiktok.com"
            ? "tiktok"
            : host === "x.com" || host === "twitter.com"
              ? "x"
              : null;
      if (!site || artist[site]) return [];
      const path = /^\/@?([a-z0-9][a-z0-9_.]{2,29})\/?$/i.exec(u.pathname);
      if (!path || (site === "tiktok" && !u.pathname.startsWith("/@"))) return [];
      const id = path[1].toLowerCase();
      if (
        /^(about|explore|accounts|reels|stories|direct|discover|intent|share|search|home|login|signup|privacy|terms|settings|legal|help|compose|messages|following|download|developer|i)$/.test(
          id,
        )
      )
        return [];
      return [{ site, id, url: `https://${site}.com/${site === "tiktok" ? "@" : ""}${id}` }];
    } catch {
      return [];
    }
  });
  return [...new Map(leads.map(lead => [lead.url, lead])).values()].slice(0, 3);
}
