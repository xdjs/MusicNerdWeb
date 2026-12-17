import { summarizeBio } from '../summarizeBio';

it('keeps a short About, on one line', () => {
    expect(summarizeBio(' A great\n\nartist. ')).toBe('A great artist.');
});

it('cuts a long About on a sentence, or marks the cut when there is none', () => {
    const cut = summarizeBio('Test Artist makes records in a converted water tower. '.repeat(8));
    expect(cut.length).toBeLessThanOrEqual(300);
    expect(cut).toMatch(/tower\.$/);
    expect(summarizeBio('a'.repeat(400))).toBe(`${'a'.repeat(300)}…`);
});
