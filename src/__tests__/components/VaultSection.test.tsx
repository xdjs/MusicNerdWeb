/// <reference types="@testing-library/jest-dom" />
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import VaultSection from '@/app/artist/[id]/_components/VaultSection';
import { EditModeContext } from '@/app/_components/EditModeContext';

jest.mock('@/app/artist/[id]/_components/RevealSection', () => function RevealSection({ children }: any) { return <section>{children}</section>; });
jest.mock('@/app/artist/[id]/_components/VaultManager', () => function VaultManager({ pendingSources, approvedSources }: any) { return <div data-testid="vault-manager" data-pending={pendingSources.map((s: any) => s.id).join(",")} data-approved={approvedSources.map((s: any) => s.id).join(",")} />; });
jest.mock('@/app/artist/[id]/_components/SuggestLoreSource', () => function SuggestLoreSource() { return <div data-testid="suggest-lore-source" />; });

const approved = [{ id: 'a', artistId: 'x', url: 'https://example.com/interview', title: 'Artist interview', status: 'approved' }];

function renderCtx(value: { isEditing: boolean; canEdit: boolean }, props: any) {
  return render(
    <EditModeContext.Provider value={{ ...value, toggle: jest.fn() }}>
      <VaultSection artistId="x" isClaimed pendingSources={props.pendingSources ?? []} approvedSources={props.approvedSources} />
    </EditModeContext.Provider>
  );
}

describe('VaultSection visibility', () => {
  it('keeps the Lore destination visible for an idle editor with no approved sources', () => {
    renderCtx({ isEditing: false, canEdit: true }, { approvedSources: [] });
    expect(screen.getByRole('heading', { name: 'Lore' })).toBeVisible();
    expect(screen.getByText(/No Lore sources to show yet/)).toBeVisible();
    expect(screen.queryByTestId('vault-manager')).not.toBeInTheDocument();
  });

  it('shows for a public viewer when approved sources exist', () => {
    renderCtx({ isEditing: false, canEdit: false }, { approvedSources: approved });
    expect(screen.getByRole('heading', {name: 'Lore'})).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Artist interview/ })).toHaveAttribute('href', 'https://example.com/interview');
    expect(screen.queryByText(/No Lore sources to show yet/)).not.toBeInTheDocument();
  });

  it('shows for an editor in edit mode even with no approved sources', () => {
    renderCtx({ isEditing: true, canEdit: true }, { approvedSources: [] });
    expect(screen.getByRole('heading', {name: 'Lore'})).toBeInTheDocument();
    expect(screen.getByTestId('vault-manager')).toBeInTheDocument();
  });

  it('gives public viewers an empty Lore state without exposing editor controls', () => {
    renderCtx({ isEditing: false, canEdit: false }, { approvedSources: [] });
    expect(screen.getByRole('heading', { name: 'Lore' })).toBeVisible();
    expect(screen.getByText(/No Lore sources to show yet/)).toBeVisible();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByTestId('vault-manager')).not.toBeInTheDocument();
  });

  it('uses the actual carousel filtering for website-only and mixed inventories', () => {
    const website = { ...approved[0], id: 'site', type: 'website', url: 'https://artist.example', title: 'Official website' };
    const { unmount } = renderCtx({ isEditing: false, canEdit: false }, { approvedSources: [website] });
    expect(screen.getByText(/No Lore sources to show yet/)).toBeVisible();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    unmount();
    renderCtx({ isEditing: false, canEdit: false }, { approvedSources: [website, ...approved] });
    expect(screen.getByRole('link', { name: /Artist interview/ })).toBeVisible();
    expect(screen.queryByRole('link', { name: /Official website/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/No Lore sources to show yet/)).not.toBeInTheDocument();
  });
});

const discogsProfile = { ...approved[0], id: 'discogs', url: 'https://www.discogs.com/artist/537324-Too-Much-Joy', title: 'Discogs artist page', type: 'profile' };
const youtubeChannel = { ...approved[0], id: 'channel', url: 'https://www.youtube.com/channel/UCkpm-wUvPJ1oLN1wGTfFodg/videos', title: 'Artist YouTube channel', type: 'interview' };
const youtubeInterview = { ...approved[0], id: 'video', url: 'https://www.youtube.com/watch?v=xfq8ThiVA3k', title: 'Tim Quirk interview', type: 'video' };

it('keeps saved profile destinations out of public Lore but keeps the video card', () => {
  renderCtx({ isEditing: false, canEdit: false }, { approvedSources: [discogsProfile, youtubeChannel, youtubeInterview] });
  expect(screen.queryByRole('link', { name: /Discogs artist page/ })).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /Artist YouTube channel/ })).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Tim Quirk interview/ })).toHaveAttribute('href', youtubeInterview.url);
});

it('filters both pending and approved profiles out of the Lore editor and count', () => {
  renderCtx({ isEditing: true, canEdit: true }, {
    approvedSources: [youtubeChannel, youtubeInterview],
    pendingSources: [{ ...discogsProfile, status: 'pending' }, { ...approved[0], status: 'pending' }],
  });
  expect(screen.getByTestId('vault-manager')).toHaveAttribute('data-pending', 'a');
  expect(screen.getByTestId('vault-manager')).toHaveAttribute('data-approved', 'video');
  expect(screen.getByRole('tab', { name: 'Lore 2' })).toBeVisible();
});
