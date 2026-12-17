"use client"
import { useEffect, useState, useRef, useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useDebounce } from 'use-debounce';
import { useSearchParams } from 'next/navigation'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import styles from '../../HomePageSplash.module.css';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from '@/components/ui/input';
import { Search, ExternalLink } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useMusicNerdUser } from "@/hooks/useMusicNerdUser";
import { requestAddArtist } from "@/lib/artist/requestAddArtist";
import { isDevMode } from "@/lib/dev-mode";
import DuplicateArtistChoice, { type DuplicateArtistCandidate, type SelectedArtistContext } from "@/app/_components/DuplicateArtistChoice";
import type { MusicPlatform } from "@/lib/musicPlatform/types";
import { requestLogin } from "@/app/_components/nav/components/requestLogin";
import { trackEvent } from "@/lib/analytics/trackEvent";
import { trackAddArtistResult } from "@/lib/analytics/trackAddArtistResult";
import { searchArtistsPath } from '@/lib/search/searchArtistsPath';
import { musicNerdApiUrl } from "@/lib/musicNerdApi/musicNerdApiUrl";

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 0,
            gcTime: 0,
            refetchOnWindowFocus: false,
        },
    },
})

interface SearchResult {
  /** Null for an artist who isn't in Music Nerd yet. */
  id: string | null;
  name: string | null;
  bandcamp?: string | null;
  youtube?: string | null;
  youtubechannel?: string | null;
  instagram?: string | null;
  x?: string | null;
  facebook?: string | null;
  tiktok?: string | null;
  isExternalOnly?: boolean;
  imageUrl?: string | null;
  platformId?: string;
  platform?: string;
  profileUrl?: string;
}

interface SearchBarProps {
    isTopSide?: boolean;
    appearance?: "nav" | "home";
}

const PENDING_ADD_KEY = 'pendingAddArtistPlatformId';
const PENDING_ADD_PLATFORM_KEY = 'pendingAddArtistPlatform';
const PENDING_ADD_TS_KEY = 'pendingAddArtistTimestamp';
const PENDING_ADD_TTL_MS = 5 * 60 * 1000; // 5 minutes

type PossibleDuplicateResponse = {
    status: 'possible_duplicate';
    artistName?: string;
    selectedArtist?: SelectedArtistContext;
    candidates: DuplicateArtistCandidate[];
    platform: MusicPlatform;
    platformId: string;
    message?: string;
    canCreateSeparate?: boolean;
};

function SearchBarInner({ isTopSide = false, appearance = "nav", signedIn }: SearchBarProps & { signedIn: boolean }) {
    const router = useRouter();
    const pathname = usePathname();
    const [openingArtist, setOpeningArtist] = useState<{ id: string; name: string } | null>(null);
    const { toast } = useToast();
    const [query, setQuery] = useState('');
    const [showResults, setShowResults] = useState(false);
    const [debouncedQuery] = useDebounce(query, 200);
    const searchParams = useSearchParams();
    const resultsContainer = useRef(null);
    const search = searchParams.get('search');
    const blurTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
    const [addingPlatformId, setAddingPlatformId] = useState<string | null>(null);
    const [isCreatingSeparate, setIsCreatingSeparate] = useState(false);
    const [duplicateChoice, setDuplicateChoice] = useState<PossibleDuplicateResponse | null>(null);
    const addRequestGenerationRef = useRef(0);
    const addRequestInFlightRef = useRef(false);

    const invalidateAddRequest = useCallback(() => {
        addRequestGenerationRef.current += 1;
    }, []);

    const handleAddArtist = useCallback(async (
        platformId: string,
        platform: string = 'deezer',
        selectedArtist?: SelectedArtistContext,
    ) => {
        if (addRequestInFlightRef.current) return;

        const requestGeneration = ++addRequestGenerationRef.current;
        addRequestInFlightRef.current = true;
        try {
            setAddingPlatformId(platformId);
            const addResult = await requestAddArtist(platformId, platform as 'deezer' | 'spotify');
            trackAddArtistResult('search', addResult);

            if (addRequestGenerationRef.current !== requestGeneration) return;

            if ((addResult.status === "success" || addResult.status === "exists") && addResult.artistId) {
                setOpeningArtist({ id: addResult.artistId, name: addResult.artistName || "artist profile" });
                setDuplicateChoice(null);
                setShowResults(false);
                setQuery('');
                router.push(`/artist/${addResult.artistId}`);
            } else if (addResult.status === "possible_duplicate") {
                setDuplicateChoice({ ...addResult, selectedArtist });
                setShowResults(false);
            } else {
                toast({
                    variant: "destructive",
                    title: addResult.status === "conflict" ? "Artist conflict" : "Error",
                    description: addResult.message || "Failed to add artist"
                });
            }
        } catch (error) {
            console.error("[SearchBar] Error adding artist:", error);
            trackEvent('add_artist', { surface: 'search', step: 'error' });
            if (addRequestGenerationRef.current === requestGeneration) {
                toast({
                    variant: "destructive",
                    title: "Error",
                    description: "Failed to add artist - please try again"
                });
            }
        } finally {
            addRequestInFlightRef.current = false;
            setAddingPlatformId(null);
        }
    }, [router, toast]);

    const handleCreateSeparate = useCallback(async () => {
        if (
            !duplicateChoice
            || duplicateChoice.canCreateSeparate === false
            || addRequestInFlightRef.current
        ) return;

        const response = duplicateChoice;
        const requestGeneration = ++addRequestGenerationRef.current;
        addRequestInFlightRef.current = true;
        setIsCreatingSeparate(true);
        try {
            const addResult = await requestAddArtist(
                response.platformId,
                response.platform,
                { forceCreate: true },
            );
            trackAddArtistResult('search', addResult);

            if (addRequestGenerationRef.current !== requestGeneration) return;

            if ((addResult.status === "success" || addResult.status === "exists") && addResult.artistId) {
                setOpeningArtist({ id: addResult.artistId, name: addResult.artistName || "artist profile" });
                setDuplicateChoice(null);
                setQuery('');
                router.push(`/artist/${addResult.artistId}`);
            } else if (addResult.status === "possible_duplicate") {
                setDuplicateChoice({ ...addResult, selectedArtist: response.selectedArtist });
            } else {
                if (addResult.status === "conflict") {
                    setDuplicateChoice(null);
                }
                toast({
                    variant: "destructive",
                    title: addResult.status === "conflict" ? "Artist conflict" : "Error",
                    description: addResult.message || "Failed to add artist",
                });
            }
        } catch (error) {
            console.error("[SearchBar] Error creating separate artist:", error);
            trackEvent('add_artist', { surface: 'search', step: 'error' });
            if (addRequestGenerationRef.current === requestGeneration) {
                toast({
                    variant: "destructive",
                    title: "Error",
                    description: "Failed to add artist - please try again",
                });
            }
        } finally {
            addRequestInFlightRef.current = false;
            setIsCreatingSeparate(false);
        }
    }, [duplicateChoice, router, toast]);

    useEffect(() => {
        setOpeningArtist(null);
    }, [pathname]);

    // After login + page reload, complete the pending add-artist flow
    useEffect(() => {
        if (!signedIn) return;
        const pendingId = sessionStorage.getItem(PENDING_ADD_KEY);
        if (!pendingId) return;

        const pendingPlatform = sessionStorage.getItem(PENDING_ADD_PLATFORM_KEY) || 'deezer';
        const timestamp = Number(sessionStorage.getItem(PENDING_ADD_TS_KEY) || '0');
        sessionStorage.removeItem(PENDING_ADD_KEY);
        sessionStorage.removeItem(PENDING_ADD_PLATFORM_KEY);
        sessionStorage.removeItem(PENDING_ADD_TS_KEY);

        // Discard stale pending adds (e.g. user dismissed login, logged in later)
        if (Date.now() - timestamp > PENDING_ADD_TTL_MS) return;

        handleAddArtist(pendingId, pendingPlatform);
    }, [signedIn, handleAddArtist]);

    useEffect(() => {
        setQuery(search ?? '');
    }, [search]);

    const { data: results = [], isLoading, isFetching, isSuccess, isError, error, refetch } = useQuery<SearchResult[]>({
        queryKey: ['searchArtists', debouncedQuery],
        queryFn: async () => {
            if (!debouncedQuery || debouncedQuery.trim() === '') return [];

            const response = await fetch(musicNerdApiUrl(searchArtistsPath(debouncedQuery)), {
                credentials: 'omit',
            });
            if (!response.ok) {
                const message = response.status === 400
                    ? 'Use a Spotify or Deezer artist link or ID.'
                    : response.status === 409
                        ? 'This artist ID has conflicting saved profiles. Please try searching by name.'
                    : response.status === 503
                        ? 'Artist lookup is temporarily unavailable. Please try again later.'
                        : 'Search failed. Please try again.';
                throw Object.assign(new Error(message), { status: response.status });
            }
            const data = await response.json();
            return data.artists;
        },
        enabled: debouncedQuery.trim() !== '',
        retry: (failureCount, searchError) => {
            const status = (searchError as Error & { status?: number }).status;
            return status !== 400 && status !== 409 && status !== 503 && failureCount < 3;
        },
    });

    // A completed search with nothing to show is the directory-coverage signal; once per query.
    const emptyReportedRef = useRef<string | null>(null);
    useEffect(() => {
        const settled = isSuccess && !isFetching && debouncedQuery.trim() !== '' && results.length === 0;
        if (!settled || emptyReportedRef.current === debouncedQuery) return;
        emptyReportedRef.current = debouncedQuery;
        trackEvent('search', { outcome: 'none', query: debouncedQuery });
    }, [isSuccess, isFetching, debouncedQuery, results.length]);

    useEffect(() => {
        if (debouncedQuery && debouncedQuery.trim() !== '' && results.length > 0) {
            setShowResults(true);
        }
    }, [debouncedQuery, results]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (isCreatingSeparate) return;

        const value = e.target.value;
        setOpeningArtist(null);
        invalidateAddRequest();
        setQuery(value);
        setDuplicateChoice(null);

        if (value.trim() === '') {
            setShowResults(false);
        } else if (appearance === 'home') {
            setShowResults(true);
        }
    };

    const handleBlur = () => {
        blurTimeoutRef.current = setTimeout(() => {
            setShowResults(false);
        }, 200);
    };

    const handleFocus = () => {
        if (blurTimeoutRef.current) {
            clearTimeout(blurTimeoutRef.current);
        }
        if (query.trim() !== '' && (results.length > 0 || appearance === 'home')) {
            setShowResults(true);
        }
    };

    useEffect(() => {
        return () => {
            addRequestGenerationRef.current += 1;
            addRequestInFlightRef.current = false;
            if (blurTimeoutRef.current) {
                clearTimeout(blurTimeoutRef.current);
            }
        };
    }, []);

    const handleResultClick = async (result: SearchResult) => {
        if (addRequestInFlightRef.current) return;
        trackEvent('search', { outcome: result.isExternalOnly ? 'external' : 'existing', query: debouncedQuery });

        if (result.isExternalOnly) {
            if (!result.platformId) return;
            trackEvent('add_artist', { surface: 'search', step: 'start' });

            if (!signedIn && !isDevMode) {
                try {
                    sessionStorage.setItem(PENDING_ADD_KEY, result.platformId);
                    sessionStorage.setItem(PENDING_ADD_PLATFORM_KEY, result.platform || 'deezer');
                    sessionStorage.setItem(PENDING_ADD_TS_KEY, String(Date.now()));
                    requestLogin('search_add');
                } catch (e) {
                    console.error("[SearchBar] Login trigger failed:", e);
                }
                return;
            }

            await handleAddArtist(
                result.platformId,
                result.platform || 'deezer',
                { name: result.name, imageUrl: result.imageUrl },
            );
            return;
        }

        setShowResults(false);
        setQuery('');
        addRequestGenerationRef.current += 1;

        if (result.id) {
            router.push(`/artist/${result.id}`);
        }
    };

    const getPlatformLabel = (platform?: string) => {
        if (!platform) return 'Deezer';
        return platform.charAt(0).toUpperCase() + platform.slice(1);
    };

    const isAddInFlight = addingPlatformId !== null || isCreatingSeparate;

    return (
        <div aria-busy={isCreatingSeparate} className={styles.searchRoot}>
            <div className="relative">
                {/* Shared homepage styling; appearance only controls result behavior. */}
                <Input
                    type="text"
                    placeholder="Search for an artist..."
                    value={query}
                    disabled={isCreatingSeparate}
                    onChange={handleInputChange}
                    onBlur={handleBlur}
                    onFocus={handleFocus}
                    aria-label="Search for an artist"
                    className={styles.searchInput}
                />
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            </div>

            {(addingPlatformId !== null || openingArtist) && (
                <div role="status" className="mt-2 text-sm text-foreground">
                    {openingArtist ? (
                        <>
                            Opening {openingArtist.name}…{" "}
                            <Link href={`/artist/${openingArtist.id}`} className="underline underline-offset-4">
                                Open profile
                            </Link>
                        </>
                    ) : "Adding artist…"}
                </div>
            )}

            <Dialog open={Boolean(duplicateChoice)} onOpenChange={(open) => {
                if (!open && !isCreatingSeparate) {
                    invalidateAddRequest();
                    setDuplicateChoice(null);
                    setShowResults(true);
                }
            }}>
                <DialogContent
                    className="mn-themed-dialog max-w-lg p-5 sm:p-6"
                    aria-busy={isCreatingSeparate}
                    onEscapeKeyDown={(event) => { if (isCreatingSeparate) event.preventDefault(); }}
                    onPointerDownOutside={(event) => { if (isCreatingSeparate) event.preventDefault(); }}
                >
                    <DialogHeader className="pr-6 text-left">
                        <DialogTitle className="text-xl">Same artist?</DialogTitle>
                        <DialogDescription className="sr-only">Compare the selected artist with existing Music Nerd profiles.</DialogDescription>
                    </DialogHeader>
                    {duplicateChoice && <DuplicateArtistChoice
                        candidates={duplicateChoice.candidates.map((candidate) => ({
                            ...candidate,
                            imageUrl: candidate.imageUrl || results.find((result) => result.id === candidate.id)?.imageUrl,
                        }))}
                        selectedArtist={duplicateChoice.selectedArtist || { name: duplicateChoice.artistName }}
                        platform={duplicateChoice.platform}
                        platformId={duplicateChoice.platformId}
                        message={duplicateChoice.message}
                        isCreatingSeparate={isCreatingSeparate}
                        canCreateSeparate={duplicateChoice.canCreateSeparate}
                        onCreateSeparate={handleCreateSeparate}
                        onCancel={() => {
                            invalidateAddRequest();
                            setDuplicateChoice(null);
                            setShowResults(true);
                        }}
                        onChooseExisting={() => {
                            invalidateAddRequest();
                            setDuplicateChoice(null);
                            setShowResults(false);
                            setQuery('');
                        }}
                    />}
                </DialogContent>
            </Dialog>

            {!duplicateChoice && showResults && results.length > 0 && (
                <div
                    ref={resultsContainer}
                    className="absolute w-full mt-2 bg-white dark:bg-gray-800 rounded-lg shadow-lg max-h-96 overflow-y-auto z-50"
                >
                    {results.map((result) => {
                        const resultImage = result.imageUrl;
                        const hasSocialLinks = result.bandcamp || result.youtube || result.youtubechannel || result.instagram || result.x || result.facebook || result.tiktok;
                        const isThisAdding = result.isExternalOnly && addingPlatformId === result.platformId;

                        return (
                            <button
                                key={result.isExternalOnly ? `ext-${result.platformId}` : result.id}
                                disabled={isAddInFlight}
                                onClick={() => handleResultClick(result)}
                                className={`w-full p-3 flex items-center gap-3 text-left disabled:opacity-50 ${
                                    result.isExternalOnly
                                        ? 'hover:bg-gray-50 dark:hover:bg-gray-700'
                                        : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                                }`}
                            >
                                <div className="flex items-center justify-center w-10 h-10">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={resultImage || "/default_pfp_pink.png"}
                                        alt={result.name ?? "Artist"}
                                        className={`object-cover rounded-full ${result.isExternalOnly ? 'w-8 h-8' : 'w-10 h-10'}`}
                                    />
                                </div>
                                <div className="flex-1">
                                    <div className={`font-medium ${result.isExternalOnly ? 'text-sm text-gray-500 dark:text-gray-400' : 'text-base text-gray-900 dark:text-white'}`}>
                                        {result.name}
                                    </div>
                                    {result.isExternalOnly && result.platformId ? (
                                        <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                                            <span className="hover:text-gray-600 hover:underline">
                                                {isThisAdding ? 'Adding...' : 'Add to MusicNerd'}
                                            </span>
                                            <span className="text-pink-400">|</span>
                                            <a
                                                href={result.profileUrl || '#'}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                onClick={(e) => e.stopPropagation()}
                                                className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-600 hover:underline"
                                            >
                                                <span>View on {getPlatformLabel(result.platform)}</span>
                                                <ExternalLink size={12} className="text-gray-500" />
                                            </a>
                                        </div>
                                    ) : hasSocialLinks && (
                                        <div className="flex items-center gap-2 mt-1">
                                            {result.bandcamp && (
                                                /* eslint-disable-next-line @next/next/no-img-element */
                                                <img src="/siteIcons/bandcamp_icon.svg" alt="Bandcamp" className="w-3.5 h-3.5 opacity-70" />
                                            )}
                                            {(result.youtube || result.youtubechannel) && (
                                                /* eslint-disable-next-line @next/next/no-img-element */
                                                <img src="/siteIcons/youtube_icon.svg" alt="YouTube" className="w-3.5 h-3.5 opacity-70" />
                                            )}
                                            {result.instagram && (
                                                /* eslint-disable-next-line @next/next/no-img-element */
                                                <img src="/siteIcons/instagram-svgrepo-com.svg" alt="Instagram" className="w-3.5 h-3.5 opacity-70" />
                                            )}
                                            {result.x && (
                                                /* eslint-disable-next-line @next/next/no-img-element */
                                                <img src="/siteIcons/x_icon.svg" alt="X" className="w-3.5 h-3.5 opacity-70" />
                                            )}
                                            {result.facebook && (
                                                /* eslint-disable-next-line @next/next/no-img-element */
                                                <img src="/siteIcons/facebook_icon.svg" alt="Facebook" className="w-3.5 h-3.5 opacity-70" />
                                            )}
                                            {result.tiktok && (
                                                /* eslint-disable-next-line @next/next/no-img-element */
                                                <img src="/siteIcons/tiktok_icon.svg" alt="TikTok" className="w-3.5 h-3.5 opacity-70" />
                                            )}
                                        </div>
                                    )}
                                </div>
                            </button>
                        );
                    })}
                </div>
            )}

            {!duplicateChoice && isError && query.trim() !== "" && query === debouncedQuery && (
                <div role="alert" className={styles.searchEmpty}>
                    <span>{error instanceof Error ? error.message : 'Search failed. Please try again.'}</span>
                    <button type="button" onClick={() => { handleFocus(); void refetch(); }} disabled={isFetching}
                        aria-label="Try search again" className="underline underline-offset-4">
                        Try again
                    </button>
                </div>
            )}

            {appearance === "home" && !duplicateChoice && showResults && isSuccess && !isFetching
                && query.trim() !== "" && query === debouncedQuery && results.length === 0 && (
                <div role="status" className={styles.searchEmpty}>
                    <strong>No artists found.</strong>
                    <span>Use + to add the artist with their Spotify or Deezer link.</span>
                </div>
            )}

            {!duplicateChoice && isLoading && (
                <div className="absolute w-full mt-2 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 text-center z-50">
                    <div className="text-gray-600 dark:text-gray-400">Searching...</div>
                </div>
            )}
        </div>
    );
}

export default function SearchBar(props: SearchBarProps) {
    // Read outside the search-only query client so the account request is shared app-wide.
    const { user } = useMusicNerdUser();
    return (
        <QueryClientProvider client={queryClient}>
            <SearchBarInner {...props} signedIn={!!user} />
        </QueryClientProvider>
    );
}
