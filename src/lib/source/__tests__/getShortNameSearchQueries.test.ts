import { getShortNameSearchQueries } from '../getShortNameSearchQueries';

it('queries handle and spaced byline within the five-query budget', () => {
    const queries = getShortNameSearchQueries('TK', 'tkthelegend', ['tkthelegend', '@TKtheLegend']);
    expect(queries).toHaveLength(5);
    expect(queries).toContain('"TK the Legend" production credits');
    expect(queries).toContain('"tkthelegend" music interview');
    expect(queries.every(query => !query.startsWith('"TK"'))).toBe(true);
});

it('does not derive a byline from an unrelated or all-lowercase account', () => {
    expect(getShortNameSearchQueries('TK', 'tkthelegend', ['tkthelegend', 'TKMusicWorld'])
        .every(query => query.startsWith('"tkthelegend" '))).toBe(true);
});
