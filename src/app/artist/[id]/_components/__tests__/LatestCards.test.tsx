import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
const mockTrackEvent = jest.fn();
beforeEach(() => { Element.prototype.scrollIntoView = jest.fn(); });
jest.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: (...args: unknown[]) => mockTrackEvent(...args) }));

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fetchArtistLatest } from '@/lib/latest/fetchArtistLatest';
import LatestCards from '../LatestCards';
import LatestSection from '../LatestSection';
import type { ArtistLatestItem } from '@/lib/artist/artistLatest';

const release: ArtistLatestItem = { id: 'release:1', kind: 'release', title: 'New record', text: 'Single by Test Artist', date: '2026-08', imageUrl: 'https://cdn.example.com/cover.jpg', imageCaption: 'New record artwork', sourceUrl: 'https://www.deezer.com/album/123', sourceLabel: 'Listen on Deezer' };
const moment: ArtistLatestItem = { id: 'moment:1', kind: 'moment', momentKind: 'video', title: 'studio session 09', text: 'If you watch the full 15 minutes, you’ll recognize the visual theme.\n\n- Dutchyyy', date: '2026-09-09T13:08:00+00:00', imageUrl: 'https://arweave.net/abc', imageCaption: 'studio session 09 artwork', sourceUrl: 'https://www.inprocess.world/collect/base:0xabc/75', sourceLabel: 'Open on In-Process' };
const answer: ArtistLatestItem = { id: 'interview:1', kind: 'interview', title: 'What inspired the record?', text: 'My hometown and its late-night trains.', date: '2026-09-01T12:00:00Z', imageUrl: null, imageCaption: 'Test Artist portrait', sourceUrl: null, sourceLabel: '' };

function setup(items = [answer, release], unavailable = false) {
    return render(<LatestCards items={items} artistName="Test Artist" artistImage="https://cdn.example.com/artist.jpg" unavailable={unavailable} />);
}

it('links saved Instagram handles in cards and full posts without nesting links in buttons', () => {
    const caption = 'Produced by @cxy and @whoiseli. Thanks @liv.corp! Email mail@example.com';
    setup([{ ...answer, id: 'instagram:one', kind: 'instagram', title: 'From Instagram', text: caption,
        sourceUrl: 'https://www.instagram.com/p/test/', sourceLabel: 'View on Instagram' }]);
    const gallery = screen.getByRole('region', { name: 'Latest updates gallery' });
    const mention = within(gallery).getByRole('link', { name: '@cxy' });
    expect(mention).toHaveAttribute('href', 'https://www.instagram.com/cxy/');
    expect(mention).toHaveAttribute('target', '_blank');
    expect(mention).toHaveAttribute('rel', 'noopener noreferrer');
    expect(mention.closest('button')).toBeNull();
    // Preview captions are clamped; keyboard users open the full post instead of focusing clipped text.
    expect(mention.tabIndex).toBe(-1);
    fireEvent.click(mention);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Read From Instagram' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('link', { name: '@whoiseli' })).toHaveAttribute('href', 'https://www.instagram.com/whoiseli/');
    expect(within(dialog).getByRole('link', { name: '@whoiseli' }).tabIndex).toBe(0);
    expect(within(dialog).getByRole('link', { name: '@liv.corp' })).toHaveAttribute('href', 'https://www.instagram.com/liv.corp/');
    expect(within(dialog).getByRole('link', { name: 'View on Instagram' })).toHaveAttribute('href', 'https://www.instagram.com/p/test/');
    expect(within(dialog).queryByRole('link', { name: /example/ })).not.toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: '@cxy' }).closest('p')).toHaveTextContent(caption);
});

it('does not interpret handles in non-Instagram updates as Instagram mentions', () => {
    setup([{ ...answer, text: 'Ask @someone about this' }]);
    fireEvent.click(screen.getByRole('button', { name: `Read ${answer.title}` }));
    expect(within(screen.getByRole('dialog')).queryByRole('link')).not.toBeInTheDocument();
});

it('returns focus to the Instagram card after closing its full post', async () => {
    setup([{ ...answer, id: 'instagram:focus', kind: 'instagram', title: 'From Instagram', text: 'With @cxy' }]);
    const opener = screen.getByRole('button', { name: 'Read From Instagram' });
    opener.focus();
    fireEvent.click(opener);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await waitFor(() => expect(opener).toHaveFocus());
});

it('reports which card kind was opened under which filter', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: `Read ${answer.title}` }));
    expect(mockTrackEvent).toHaveBeenCalledWith('latest_card_open', { kind: 'interview', filter: 'all' });
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    fireEvent.click(screen.getByRole('button', { name: 'Releases' }));
    fireEvent.click(screen.getByRole('button', { name: 'Read New record' }));
    expect(mockTrackEvent).toHaveBeenLastCalledWith('latest_card_open', { kind: 'release', filter: 'release' });
});

it('keeps the heading simple and hides the native scrollbar', () => {
    setup();
    expect(screen.getByRole('heading', { name: 'Latest' })).toBeInTheDocument();
    expect(screen.queryByText(/The story keeps going/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Music, moments/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Scroll to explore/)).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Latest updates gallery' })).toHaveClass('scrollbar-hide');
});

it('filters by source, opens full text, and links to the actual release', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Releases' }));
    expect(screen.queryByRole('button', { name: `Read ${answer.title}` })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Read New record' }));
    const detail = screen.getByRole('dialog');
    expect(within(detail).getByRole('heading', { name: 'Listen to New record' })).toBeInTheDocument();
    expect(within(detail).getByText('Test Artist')).toBeInTheDocument();
    expect(within(detail).getByRole('link', { name: 'Listen on Deezer' })).toHaveAttribute('href', release.sourceUrl);
    fireEvent.click(within(detail).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('preserves the artist answer and does not invent a source for a static question', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: `Read ${answer.title}` }));
    const detail = screen.getByRole('dialog');
    expect(within(detail).getByText(`“${answer.text}”`)).toBeInTheDocument();
    expect(within(detail).queryByRole('link')).not.toBeInTheDocument();
});

it('focuses a keyboard-scrollable viewport for long answers without any source action', async () => {
    setup([{ ...answer, text: 'An unsourced answer with a long story. '.repeat(80) }]);
    fireEvent.click(screen.getByRole('button', { name: `Read ${answer.title}` }));
    const dialog = screen.getByRole('dialog');
    const content = within(dialog).getByRole('region', { name: 'Update content' });
    expect(content).toHaveAttribute('tabindex', '0');
    await waitFor(() => expect(content).toHaveFocus());
    expect(within(content).queryByRole('link')).not.toBeInTheDocument();
    expect(within(content).queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Close' })).toBeInTheDocument();
});

it('recovers a failed contextual image using the artist portrait then the local fallback', () => {
    setup([release]);
    fireEvent.error(screen.getByAltText('New record artwork'));
    expect(screen.getByAltText('Test Artist portrait')).toHaveAttribute('src', 'https://cdn.example.com/artist.jpg');
    fireEvent.error(screen.getByAltText('Test Artist portrait'));
    expect(screen.getByAltText('Test Artist portrait').getAttribute('src')).toMatch(/\/default_pfp_pink\.png$/);
});

it.each(['instagram', 'interview', 'moment'] as const)('shows the complete %s image and preserves its fallback and source action when expanded', kind => {
    const post: ArtistLatestItem = { ...answer, id: `${kind}:image`, kind, title: 'From Instagram',
        imageUrl: 'https://cdn.example.com/post.jpg', imageCaption: 'Full announcement including the bottom lyrics',
        sourceUrl: 'https://www.instagram.com/p/test/', sourceLabel: 'View on Instagram' };
    setup([post, release]);
    const cardImage = screen.getByAltText(post.imageCaption);
    expect(cardImage).toHaveClass('object-cover');
    expect(screen.getByText(kind === 'instagram' ? 'Read the post' : kind === 'interview' ? 'Read their answer' : 'Open on In-Process')).toHaveClass('text-highlightpink');
    fireEvent.error(cardImage);
    expect(screen.getByAltText('Test Artist portrait')).toHaveAttribute('src', 'https://cdn.example.com/artist.jpg');
    expect(screen.getByAltText(release.imageCaption)).toHaveAttribute('src', release.imageUrl);
    fireEvent.click(screen.getByRole('button', { name: 'Read From Instagram' }));
    const dialog = screen.getByRole('dialog');
    const fullImage = within(dialog).getByAltText(post.imageCaption);
    expect(fullImage).toHaveClass('object-contain');
    expect(fullImage.parentElement).toHaveStyle({ aspectRatio: '4 / 5' });
    const source = within(dialog).getByRole('link', { name: 'View on Instagram' });
    expect(source).toHaveAttribute('href', post.sourceUrl);
    expect(source).toHaveAttribute('rel', 'noopener noreferrer');
    expect(source).toHaveClass('button-pink', 'bg-highlightpink', 'text-black');
    fireEvent.error(fullImage);
    fireEvent.error(within(dialog).getByAltText('Test Artist portrait'));
    expect(within(dialog).getByAltText('Test Artist portrait').getAttribute('src')).toMatch(/\/default_pfp_pink\.png$/);
});

it('keeps all gallery previews at the original compact height while opening complete content', () => {
    const post: ArtistLatestItem = { ...answer, id: 'instagram:compact', kind: 'instagram',
        title: 'Tall post', imageUrl: 'https://cdn.example.com/tall.jpg', imageCaption: 'Tall artwork',
        imageDimensions: { width: 361, height: 640 }, text: 'Long caption. '.repeat(80) };
    setup([answer, release, moment, post]);
    const gallery = screen.getByRole('region', { name: 'Latest updates gallery' });
    for (const article of within(gallery).getAllByRole('article')) {
        expect(article.firstElementChild).toHaveClass('h-[300px]');
    }
    fireEvent.click(screen.getByRole('button', { name: 'Read Tall post' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByAltText('Tall artwork')).toHaveClass('object-contain');
    expect(within(dialog).getByText(post.text.trim())).toBeInTheDocument();
});

it('reserves retained portrait, square and landscape ratios in expanded images before loading and during fallback', () => {
    const posts = [[361, 640], [640, 640], [640, 427]].map(([width, height], i): ArtistLatestItem => ({
        ...answer, id: `instagram:ratio-${i}`, kind: 'instagram', title: `Post ${i}`,
        imageUrl: `https://cdn.example.com/ratio-${i}.jpg`, imageCaption: `Image ${i}`, imageDimensions: { width, height },
    }));
    setup(posts);
    for (const [i, post] of posts.entries()) {
        fireEvent.click(screen.getByRole('button', { name: `Read Post ${i}` }));
        const image = within(screen.getByRole('dialog')).getByAltText(`Image ${i}`);
        const frame = image.parentElement!;
        expect(frame).toHaveStyle({ aspectRatio: `${post.imageDimensions!.width} / ${post.imageDimensions!.height}` });
        fireEvent.error(image);
        expect(frame).toHaveStyle({ aspectRatio: `${post.imageDimensions!.width} / ${post.imageDimensions!.height}` });
        fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    }
    fireEvent.click(screen.getByRole('button', { name: 'Read Post 2' }));
    expect(within(screen.getByRole('dialog')).getByAltText('Image 2').parentElement).toHaveStyle({ aspectRatio: '640 / 427' });
});

it('uses loaded landscape proportions without metadata and updates them when the expanded image falls back', async () => {
    setup([moment]);
    fireEvent.click(screen.getByRole('button', { name: `Read ${moment.title}` }));
    const dialog = screen.getByRole('dialog');
    const image = within(dialog).getByAltText(moment.imageCaption);
    Object.defineProperties(image, { naturalWidth: { configurable: true, value: 1600 }, naturalHeight: { configurable: true, value: 900 } });
    fireEvent.load(image);
    await waitFor(() => expect(image.parentElement).toHaveStyle({ aspectRatio: '1600 / 900' }));
    fireEvent.error(image);
    const fallback = within(dialog).getByAltText('Test Artist portrait');
    Object.defineProperties(fallback, { naturalWidth: { configurable: true, value: 480 }, naturalHeight: { configurable: true, value: 640 } });
    fireEvent.load(fallback);
    await waitFor(() => expect(fallback.parentElement).toHaveStyle({ aspectRatio: '480 / 640' }));
    expect(within(dialog).getAllByRole('img')).toHaveLength(1);
    expect(within(dialog).getByRole('link', { name: 'Open on In-Process' })).toHaveAttribute('href', moment.sourceUrl);
});

it('distinguishes no activity from unavailable activity', () => {
    const view = setup([]);
    expect(screen.getByText(/When Test Artist shares/)).toBeInTheDocument();
    view.rerender(<LatestCards items={[]} artistName="Test Artist" artistImage="" unavailable />);
    expect(screen.getByText(/couldn’t load right now/)).toBeInTheDocument();
});

it('keeps available cards when another source fails', () => {
    setup([answer], true);
    expect(screen.getByRole('status')).toHaveTextContent('Some updates couldn’t load');
    expect(screen.getByRole('button', { name: `Read ${answer.title}` })).toBeInTheDocument();
});

it('keeps every update in one gallery and supports arrow controls and filter reset', () => {
    setup([answer, ...Array.from({ length: 7 }, (_, index) => ({ ...release, id: `release:${index}`, title: `Record ${index}` }))]);
    const gallery = screen.getByRole('region', { name: 'Latest updates gallery' });
    expect(within(gallery).getAllByRole('article')).toHaveLength(8);
    expect(screen.queryByRole('button', { name: /Show all/ })).not.toBeInTheDocument();
    const scrollBy = jest.fn();
    Object.defineProperties(gallery, {
        clientWidth: { configurable: true, value: 700 },
        scrollWidth: { configurable: true, value: 2688 },
        scrollBy: { configurable: true, value: scrollBy },
    });
    jest.spyOn(gallery.firstElementChild!, 'getBoundingClientRect').mockReturnValue({ width: 320 } as DOMRect);
    fireEvent.scroll(gallery);
    expect(screen.getByRole('button', { name: 'Previous updates' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Next updates' }));
    expect(scrollBy).toHaveBeenLastCalledWith({ left: 336 });
    gallery.scrollLeft = 336;
    fireEvent.scroll(gallery);
    fireEvent.click(screen.getByRole('button', { name: 'Previous updates' }));
    expect(scrollBy).toHaveBeenLastCalledWith({ left: -336 });
    fireEvent.keyDown(gallery, { key: 'ArrowRight' });
    expect(scrollBy).toHaveBeenLastCalledWith({ left: 336 });
    fireEvent.click(screen.getByRole('button', { name: 'Lore' }));
    expect(gallery.scrollLeft).toBe(0);
    expect(within(gallery).getAllByRole('article')).toHaveLength(1);
});

it('opens a flat release picker with logos and no dropdown or artist-only destinations', () => {
    const spotify = { siteName: 'spotify', label: 'Spotify', href: 'https://open.spotify.com/album/2up3OPMp9Tb4dAKM2erWXQ', iconSrc: '/siteIcons/spotify_icon.svg' };
    render(<LatestCards items={[{ ...release, listeningLinks: [spotify] }]} artistName="Test Artist" artistImage="" unavailable={false}
        artistListeningLinks={[{ ...spotify, href: 'https://open.spotify.com/artist/123' }, { siteName: 'bandcamp', label: 'Bandcamp', href: 'https://test.bandcamp.com/', iconSrc: '/siteIcons/bandcamp_icon.svg' }]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Read New record' }));
    const detail = screen.getByRole('dialog');
    expect(within(detail).getByRole('link', { name: 'Listen on Spotify' })).toHaveAttribute('href', spotify.href);
    expect(within(detail).getByRole('link', { name: 'Listen on Deezer' })).toHaveAttribute('href', release.sourceUrl);
    expect(within(detail).queryByRole('link', { name: 'Listen on Bandcamp' })).not.toBeInTheDocument();
    expect(within(detail).queryByText('More from Test Artist')).not.toBeInTheDocument();
    expect(detail.querySelector('details')).toBeNull();
    expect(within(detail).queryByText('Single by Test Artist')).not.toBeInTheDocument();
    expect(within(detail).getAllByRole('link')).toHaveLength(2);
});

jest.mock('@/lib/latest/fetchArtistLatest', () => ({ fetchArtistLatest: jest.fn() }));
const mockLatest = (items: ArtistLatestItem[], failedSources: string[] = []) => jest.mocked(fetchArtistLatest).mockResolvedValue({ items, failedSources });
const withQueries = () => {
    const client = new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } });
    return function Queries({ children }: { children: React.ReactNode }) { return <QueryClientProvider client={client}>{children}</QueryClientProvider>; };
};

it('carries catalog and approved-source release links through the section into the actual dialog', async () => {
    const spotify = { siteName: 'spotify', label: 'Spotify', href: 'https://open.spotify.com/album/2up3OPMp9Tb4dAKM2erWXQ', iconSrc: '/siteIcons/spotify_icon.svg' };
    mockLatest([{ ...release, listeningLinks: [spotify] }]);
    const appleUrl = 'https://music.apple.com/us/album/new-record/123';
    render(<LatestSection artistId="artist-1" artistName="Test Artist" imageUrl="" sources={[{ title: 'New record by Test Artist', url: appleUrl }]} />, { wrapper: withQueries() });
    expect(screen.getByRole('status')).toHaveTextContent('Loading updates…');
    fireEvent.click(await screen.findByRole('button', { name: 'Read New record' }));
    expect(screen.getByRole('link', { name: 'Listen on Apple Music' })).toHaveAttribute('href', appleUrl);
    expect(screen.getByRole('link', { name: 'Listen on Spotify' })).toHaveAttribute('href', spotify.href);
    expect(screen.getByRole('link', { name: 'Listen on Deezer' })).toHaveAttribute('href', release.sourceUrl);
});

it('shows In-Process moments as Latest cards with their own filter and a link out to the moment', () => {
    setup([answer, moment, release]);
    fireEvent.click(screen.getByRole('button', { name: 'Socials' }));
    expect(screen.queryByRole('button', { name: `Read ${answer.title}` })).not.toBeInTheDocument();
    const card = screen.getByRole('button', { name: `Read ${moment.title}` });
    expect(within(card).getByText('In-Process')).toBeInTheDocument();
    expect(within(card).getByText('Video')).toBeInTheDocument();
    expect(within(card).getByText('Open on In-Process')).toBeInTheDocument();
    expect(within(card).getByText(/If you watch the full 15 minutes/)).not.toHaveClass('sr-only');
    fireEvent.click(card);
    const detail = screen.getByRole('dialog');
    expect(within(detail).getByRole('heading', { name: moment.title })).toBeInTheDocument();
    expect(within(detail).getByText(/- Dutchyyy$/)).toHaveClass('whitespace-pre-wrap');
    expect(within(detail).getByRole('link', { name: 'Open on In-Process' })).toHaveAttribute('href', moment.sourceUrl);
});

it('falls back to All when the selected filter no longer exists after navigating to another artist', () => {
    const { rerender } = render(<LatestCards items={[answer, moment, release]} artistName="Test Artist" artistImage="https://cdn.example.com/artist.jpg" unavailable={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Socials' }));
    expect(screen.getAllByRole('article')).toHaveLength(1);
    // Client navigation to an artist without moments re-renders the same component with new items.
    rerender(<LatestCards items={[answer, release]} artistName="Other Artist" artistImage="https://cdn.example.com/other.jpg" unavailable={false} />);
    expect(screen.getByRole('button', { name: 'Socials' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByRole('article')).toHaveLength(2);
});

it('remounts the cards for a different artist so an open dialog does not carry over on client navigation', async () => {
    mockLatest([answer, moment]);
    const { rerender } = render(<LatestSection artistId="artist-1" artistName="Test Artist" imageUrl="" />, { wrapper: withQueries() });
    fireEvent.click(await screen.findByRole('button', { name: `Read ${moment.title}` }));
    expect(screen.getByRole('dialog')).toHaveTextContent(moment.title);
    // Client navigation to another artist: the page renders the same section with that artist's items.
    mockLatest([release]);
    rerender(<LatestSection artistId="artist-2" artistName="Other Artist" imageUrl="" />);
    expect(await screen.findByRole('button', { name: 'Read New record' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Filter artist updates' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Read New record' })).toBeInTheDocument();
});

it('shows every category without nested filters in the actual artist Latest section', async () => {
    const post: ArtistLatestItem = { ...moment, id: 'post:1', kind: 'instagram', title: 'Studio photo', momentKind: undefined };
    mockLatest([answer, release, moment, post]);
    render(<LatestSection artistId="artist-1" artistName="Test Artist" imageUrl="" />, { wrapper: withQueries() });
    expect(await screen.findAllByRole('article')).toHaveLength(4);
    expect(screen.queryByRole('group', { name: 'Filter artist updates' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(4);
    for (const item of [answer, release, moment, post]) {
        expect(screen.getByRole('button', { name: `Read ${item.title}` })).toBeInTheDocument();
    }
});


it('groups Instagram and In-Process under Socials without changing card labels', () => {
    const post: ArtistLatestItem = {...moment, id:'post:1', kind:'instagram', title:'Studio photo', momentKind:undefined};
    setup([release, answer, moment, post]);
    fireEvent.click(screen.getByRole('button', {name:'Socials'}));
    expect(screen.getAllByRole('article')).toHaveLength(2);
    expect(screen.getByText('Instagram')).toBeInTheDocument();
    expect(screen.getByText('In-Process')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', {name:'Lore'}));
    expect(screen.getByRole('button', {name:`Read ${answer.title}`})).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(1);
});
it('keeps an empty category selected and explains its empty state', () => {
    setup([release]);
    fireEvent.click(screen.getByRole('button', {name:'Lore'}));
    expect(screen.getByRole('button', {name:'Lore'})).toHaveAttribute('aria-pressed','true');
    expect(screen.getByText('No Lore updates yet.')).toBeInTheDocument();
});
it('fades only carousel edges with more content and clears fades at either end', () => {
    setup();
    const gallery = screen.getByRole('region', { name: 'Latest updates gallery' });
    Object.defineProperties(gallery, { scrollWidth: { value: 1000 }, clientWidth: { value: 400 }, scrollLeft: { value: 0, writable: true } });
    fireEvent.scroll(gallery);
    expect(gallery).toHaveAttribute('data-fade-start', 'false');
    expect(gallery).toHaveAttribute('data-fade-end', 'true');
    gallery.scrollLeft = 200; fireEvent.scroll(gallery);
    expect(gallery).toHaveAttribute('data-fade-start', 'true');
    gallery.scrollLeft = 600; fireEvent.scroll(gallery);
    expect(gallery).toHaveAttribute('data-fade-end', 'false');
});

it('identifies a failed provider without labeling the whole feed broken', () => {
  render(<LatestCards items={[release]} artistName="Artist" artistImage="/test.png" unavailable unavailableSources={['Spotify']} />);
  expect(screen.getByRole('status')).toHaveTextContent('Spotify updates couldn’t load. Showing what’s available.');
});

it('says which sources failed and still shows saved cards', async () => {
    mockLatest([release], ['Spotify']);
    render(<LatestSection artistId="artist-1" artistName="Test Artist" imageUrl="" />, { wrapper: withQueries() });
    expect(await screen.findByText('Spotify updates couldn’t load. Showing what’s available.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Read New record' })).toBeInTheDocument();
});

it('says Latest couldn’t load when the request keeps failing', async () => {
    jest.mocked(fetchArtistLatest).mockRejectedValue(new Error('down'));
    render(<LatestSection artistId="artist-1" artistName="Test Artist" imageUrl="" />, { wrapper: withQueries() });
    expect(await screen.findByText('Latest updates couldn’t load right now. Please try again later.')).toBeInTheDocument();
});
