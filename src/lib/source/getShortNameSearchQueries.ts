/** Use a corroborated handle and the spacing suggested by its saved casing. */
export function getShortNameSearchQueries(
    artistName: string,
    shortNameHandle: string,
    accounts: (string | null | undefined)[],
): string[] {
    // Try a spaced byline if the saved spelling has word boundaries after the
    // name prefix (e.g. TKtheLegend). Never guess them from lowercase text.
    const suffix = accounts
        .map(account => account?.trim().replace(/^@/, ""))
        .filter((handle): handle is string => handle?.toLowerCase() === shortNameHandle)
        .map(handle => handle.slice(artistName.trim().length).replace(/([a-z0-9])([A-Z])/g, "$1 $2"))
        .find(value => value.includes(" "));
    const byline = suffix ? `${artistName.trim()} ${suffix}` : shortNameHandle;
    return [
        `"${shortNameHandle}" music interview`,
        `"${byline}" music interview artist feature`,
        `"${shortNameHandle}" music review`,
        `"${shortNameHandle}" release`,
        `"${byline}" production credits`,
    ];
}
