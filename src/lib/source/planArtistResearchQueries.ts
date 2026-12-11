/** Five bounded searches across account discovery and editorial coverage. */
export function planArtistResearchQueries(input: {
  name: string;
  releases?: string[];
  handles?: (string | null | undefined)[];
}): { lane: "links" | "lore" | "editorial"; query: string }[] {
  const name = input.name
    .replace(/["\r\n]/g, " ")
    .trim()
    .slice(0, 100);
  const clean = (value: string) =>
    value
      .replace(/["\r\n]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  const handles = (input.handles ?? []).map(v => v?.trim().replace(/^@/, "") ?? "");
  const normalized = handles.map(v => v.toLowerCase());
  const short = /^[a-z0-9]{1,3}$/i.test(name);
  const handle = short
    ? normalized.find(
        (h, index) =>
          /^[a-z0-9_.]{6,30}$/.test(h) &&
          h.startsWith(name.toLowerCase()) &&
          normalized.indexOf(h) !== index,
      )
    : undefined;
  const suffix = handle
    ? handles
        .filter(h => h.toLowerCase() === handle)
        .map(h => h.slice(name.length).replace(/([a-z0-9])([A-Z])/g, "$1 $2"))
        .find(s => s.includes(" "))
    : undefined;
  const byline = suffix ? `${name} ${suffix}` : (handle ?? name);
  const releases = [
    ...new Map(
      (input.releases ?? [])
        .map(clean)
        .filter(t => t.length >= 3 && t.length <= 100)
        .map(title => [title.toLowerCase(), title]),
    ).values(),
  ];
  const subject = `"${byline}"`;
  const base = `"${handle ?? name}"`;
  return [
    { lane: "links", query: `${base} official website social music` },
    { lane: "lore", query: `${base} music artist interview podcast` },
    {
      lane: "lore",
      query: releases[0]
        ? `${subject} "${releases[0]}" interview feature`
        : `${subject} music review`,
    },
    {
      lane: "links",
      query:
        releases[1] || releases[0]
          ? `${subject} "${releases[1] ?? releases[0]}" official release`
          : handle
            ? `${subject} release`
            : name,
    },
    { lane: "editorial", query: `${subject} musician interview magazine podcast` },
  ];
}
