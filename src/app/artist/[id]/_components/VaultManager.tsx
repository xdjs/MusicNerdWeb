"use client";
import { getSourceReviewKey } from "@/lib/source/getSourceReviewKey";
import { isLoreProfileDestination } from "@/lib/sources/isLoreProfileDestination";
import { normalizePublicUrl } from "@/lib/links/normalizePublicUrl";


import { useContext, useState, useRef, useMemo, useEffect } from "react";
import { ChevronDown, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { EditModeContext } from "@/app/_components/EditModeContext";
import SourceCard from "./SourceCard";
import SourcePublicationControl from "./SourcePublicationControl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { searchWebForCallerSources } from "@/lib/source/searchWebForCallerSources";
import { requestArtistSources } from "@/lib/source/requestArtistSources";
import { SOURCE_TYPE_COLORS, type SourceType } from "@/lib/source/sourceTypes";
import type { ArtistVaultSource } from "@/server/db/DbTypes";
import { MAX_VAULT_FILE_BYTES, VAULT_UPLOAD_LIMIT_LABEL } from '@/lib/vaultUpload';
import { requestVaultUpload } from '@/lib/source/requestVaultUpload';
import { trackEvent } from '@/lib/analytics/trackEvent';

interface VaultManagerProps {
  artistId: string;
  /** Reuse moderation without the Lore upload/search form in Links. */
  reviewOnly?: boolean;
  canPublishSources?: boolean;
  pendingSources: ArtistVaultSource[];
  approvedSources: ArtistVaultSource[];
}

export default function VaultManager({ artistId, pendingSources, approvedSources, reviewOnly = false, canPublishSources = false }: VaultManagerProps) {
  const { isEditing } = useContext(EditModeContext);
  const { toast } = useToast();
  const router = useRouter();
  // Server refreshes can resolve a newly uploaded source's contributor while
  // the local lists preserve optimistic approvals/deletions.
  const contributorNames = useMemo(() => new Map(
    [...pendingSources, ...approvedSources].map(source => [source.id, source.contributorName])
  ), [pendingSources, approvedSources]);
  const [pending, setPending] = useState(pendingSources);
  const [approved, setApproved] = useState(approvedSources);
  const serverReviewKey = getSourceReviewKey(artistId, 'lore', pendingSources, approvedSources);
  const previousReviewKey = useRef(serverReviewKey);
  useEffect(() => {
    if (previousReviewKey.current === serverReviewKey) return;
    previousReviewKey.current = serverReviewKey;
    // Replace only server-owned rows. URL/search/upload drafts and selection stay mounted.
    setPending(pendingSources);
    setApproved(approvedSources);
    const existingIds = new Set(approvedSources.map(source => source.id));
    setSelectedIds(previous => new Set([...previous].filter(id => existingIds.has(id))));
  }, [serverReviewKey, pendingSources, approvedSources]);

  const [searching, setSearching] = useState(false);
  const [searchPhraseIdx, setSearchPhraseIdx] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [newUrl, setNewUrl] = useState("");
  const [addingUrl, setAddingUrl] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [sourceQuery, setSourceQuery] = useState("");
  const [sourcePage, setSourcePage] = useState(0);
  const [pendingPage, setPendingPage] = useState(0);
  const pendingPageCount = Math.max(1, Math.ceil(pending.length / 5));
  const currentPendingPage = Math.min(pendingPage, pendingPageCount - 1);
  const visiblePending = reviewOnly ? pending : pending.slice(currentPendingPage * 5, currentPendingPage * 5 + 5);
  const fileRef = useRef<HTMLInputElement>(null);
  const pendingCompletions = useRef(new Map<string, string>());

  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const s of approved) {
      const t = s.type ?? "article";
      counts[t] = (counts[t] ?? 0) + 1;
    }
    return counts;
  }, [approved]);

  const uniqueTypes = useMemo(() => Object.keys(typeCounts).sort(), [typeCounts]);

  const filteredApproved = useMemo(() => approved.filter(source => {
    if (typeFilter && (source.type ?? "article") !== typeFilter) return false;
    const query = sourceQuery.trim().toLowerCase();
    return reviewOnly || !query || `${source.title ?? source.fileName ?? ''} ${source.url}`.toLowerCase().includes(query);
  }), [approved, typeFilter, sourceQuery, reviewOnly]);
  const pageCount = Math.max(1, Math.ceil(filteredApproved.length / 5));
  const currentPage = Math.min(sourcePage, pageCount - 1);
  const visibleApproved = reviewOnly ? filteredApproved : filteredApproved.slice(currentPage * 5, currentPage * 5 + 5);
  useEffect(() => { setSourcePage(0); setSelectedIds(new Set()); }, [sourceQuery, typeFilter]);

  // Rotating status phrases for the web-search button so a 10–30s wait feels alive.
  const SEARCH_PHRASES = useMemo(
    () => ["Searching the web…", "Reading sources…", "Finding press mentions…", "Almost there…"],
    []
  );
  useEffect(() => {
    if (!searching) {
      setSearchPhraseIdx(0);
      return;
    }
    const id = setInterval(() => {
      setSearchPhraseIdx((i) => (i + 1) % SEARCH_PHRASES.length);
    }, 2500);
    return () => clearInterval(id);
  }, [searching, SEARCH_PHRASES.length]);

  if (!isEditing) return null;

  async function handleApprove(id: string) {
    const res = await requestArtistSources(artistId, { method: "PATCH", sourceId: id, body: { status: "approved" } });
    if (res.success) {
      const moved = pending.find(s => s.id === id);
      setPending(prev => prev.filter(s => s.id !== id));
      if (moved) setApproved(prev => [{ ...moved, status: "approved" }, ...prev]);
      router.refresh();
    } else {
      toast({ title: "Couldn't approve source", description: res.error ?? "Please try again", variant: "destructive" });
    }
  }

  async function handleReject(id: string) {
    const res = await requestArtistSources(artistId, { method: "PATCH", sourceId: id, body: { status: "rejected" } });
    if (res.success) {
      setPending(prev => prev.filter(s => s.id !== id));
      router.refresh();
    } else {
      toast({ title: "Couldn't reject source", description: res.error ?? "Please try again", variant: "destructive" });
    }
  }

  async function handleDelete(id: string) {
    const res = reviewOnly
      ? await requestArtistSources(artistId, { method: "PATCH", sourceId: id, body: { status: "rejected" } })
      : await requestArtistSources(artistId, { method: "DELETE", sourceId: id });
    if (res.success) {
      setPending(prev => prev.filter(s => s.id !== id));
      setApproved(prev => prev.filter(s => s.id !== id));
      setSelectedIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      router.refresh();
    } else {
      toast({ title: "Couldn't delete source", description: res.error ?? "Please try again", variant: "destructive" });
    }
  }

  async function handleBulkDelete() {
    if (selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);
    setDeleting(true);
    try {
      const res = await requestArtistSources(artistId, { method: "DELETE", body: { sourceIds: ids } });
      if (res.success) {
        const idSet = new Set(ids);
        setApproved(prev => prev.filter(s => !idSet.has(s.id)));
        setSelectedIds(new Set());
        toast({ title: `${res.count ?? ids.length} source${(res.count ?? ids.length) > 1 ? "s" : ""} deleted` });
        router.refresh();
      } else {
        toast({ title: "Couldn't delete sources", description: res.error ?? "Please try again", variant: "destructive" });
      }
    } finally {
      setDeleting(false);
    }
  }

  function toggleSelect(id: string) {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAllApproved() {
    if (selectedIds.size === filteredApproved.length && filteredApproved.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredApproved.map(s => s.id)));
    }
  }

  async function handleTypeChange(id: string, type: string) {
    const res = await requestArtistSources(artistId, { method: "PATCH", sourceId: id, body: { type } });
    if (!res.success) {
      toast({ title: "Couldn't update type", description: res.error ?? "Please try again", variant: "destructive" });
    } else {
      setPending(prev => prev.map(s => s.id === id ? { ...s, type } : s));
      setApproved(prev => prev.map(s => s.id === id ? { ...s, type } : s));
      router.refresh();
    }
  }

  async function handleAddUrl() {
    const url = normalizePublicUrl(newUrl);
    if (!url) {
      toast({ title: "Enter a valid website address", description: "For example, yourname.com", variant: "destructive" });
      return;
    }
    if (isLoreProfileDestination(url)) {
      toast({ title: "Profile pages belong in Links", description: "For Lore, use a specific interview or video URL.", variant: "destructive" });
      return;
    }
    setNewUrl(url);
    setAddingUrl(true);
    try {
      const res = await requestArtistSources(artistId, { method: "POST", body: { url } });
      if (res.success) {
        setNewUrl("");
        if (res.source) {
          const source = res.source;
          const updateList = source.status === "approved" ? setApproved : setPending;
          updateList(prev => [source, ...prev.filter(item => item.id !== source.id)]);
        }
        toast({ title: "Source added", description: res.warning ?? (res.source?.status === "approved" ? "Added to Lore." : "Added to pending review.") });
        router.refresh();
      } else {
        toast({ title: "Couldn't add source", description: res.error ?? "Please try again", variant: "destructive" });
      }
    } finally {
      setAddingUrl(false);
    }
  }

  async function handleWebSearch() {
    setSearching(true);
    try {
      const res = await searchWebForCallerSources(artistId);
      if (res.success) {
        // Derive both the count shown and the list update from the same array, so the
        // toast can never claim "Found N" while nothing actually renders.
        const found = (res.sources ?? []).filter(source => !isLoreProfileDestination(source.url));
        if (found.length === 0) {
          toast({ title: "No new sources found" });
        } else {
          // Show the found sources immediately in the pending list — no manual refresh.
          setPending(prev => [...found, ...prev]);
          toast({ title: `Found ${found.length} source(s)`, description: "Added below for you to review." });
        }
      } else {
        toast({ title: "Search failed", description: res.error ?? "Please try again", variant: "destructive" });
      }
    } finally {
      setSearching(false);
    }
  }

  async function handleUpload(file: File) {
    if (file.size > MAX_VAULT_FILE_BYTES) {
      toast({ title: `Couldn't upload ${file.name}`, description: `Maximum ${VAULT_UPLOAD_LIMIT_LABEL}. Compress or split the file and try again.`, variant: 'destructive' });
      return;
    }
    setUploading(true);
    const retryKey = JSON.stringify([artistId, file.name, file.size, file.type, file.lastModified]);
    try {
      let ticket = pendingCompletions.current.get(retryKey);
      let signedType: string | undefined;
      if (!ticket) {
      const signing = await requestVaultUpload('sign', { artistId, name: file.name, type: file.type, size: file.size });
      const signed = await signing.json();
      if (!signing.ok) throw new Error(signed.error ?? 'Could not prepare upload');
      const fd = new FormData();
      fd.append('cacheControl', '3600');
      fd.append('', new Blob([file], { type: signed.contentType }), file.name);
      const uploaded = await fetch(signed.signedUrl, { method: 'PUT', body: fd });
      if (!uploaded.ok) throw new Error('File storage rejected the upload. Please try again.');
      ticket = signed.ticket as string;
      signedType = signed.contentType;
      pendingCompletions.current.set(retryKey, signed.ticket);
      }
      const res = await requestVaultUpload('complete', { ticket });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.source) {
        pendingCompletions.current.delete(retryKey);
        // A retried ticket may return the already-saved source, which Web's route never counted.
        if (signedType) trackEvent('profile_edit', { action: 'vault_upload', target: signedType });
        if (!data.receiptOnly) setApproved(prev => [data.source, ...prev.filter(s => s.id !== data.source.id)]);
        toast({ title: "File uploaded", description: data.warning });
        router.refresh();
      } else {
        if (res.status === 400 || res.status === 403 || res.status === 410) pendingCompletions.current.delete(retryKey);
        toast({ title: `Couldn't upload ${file.name}`, description: data.error || "Upload failed", variant: "destructive" });
      }
    } catch (error) {
      toast({ title: `Couldn't upload ${file.name}`, description: error instanceof Error ? error.message : "Network error", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  }

  async function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files ?? []);
    for (const f of files) await handleUpload(f);
  }

  return (
    <div className="space-y-4">
      {!reviewOnly && <>
      <details className="group rounded-xl border border-black/10 p-3 text-foreground dark:border-white/15"><summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium [&::-webkit-details-marker]:hidden"><span>Add sources <span className="ml-1 text-xs font-normal text-muted-foreground">URL, file, or web search</span></span><ChevronDown size={18} aria-hidden="true" className="shrink-0 group-open:rotate-180" /></summary><div className="mt-4 space-y-3">
      {/* What Lore is for */}
      <p className="text-xs text-muted-foreground leading-relaxed">
        Add articles, interviews, or files for Music Nerd to use when answering questions about you.
      </p>

      {/* Add a source by URL */}
      <div className="flex gap-2">
        <Input
          type="text"
          inputMode="url"
          placeholder="Add a source by URL…"
          value={newUrl}
          onChange={(e) => setNewUrl(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAddUrl(); } }}
          className="flex-1 text-black dark:text-white"
        />
        <Button size="sm" variant="glass" disabled={addingUrl || !newUrl.trim()} onClick={handleAddUrl}>
          {addingUrl ? "Adding…" : "Add"}
        </Button>
      </div>

      {/* Upload (drop zone + click) and web search */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`rounded-lg border-2 border-dashed p-4 transition-colors ${
          dragOver ? "border-pastypink bg-pastypink/10" : "border-white/30 dark:border-white/15"
        }`}
      >
        <input
          ref={fileRef}
          type="file"
          multiple
          accept=".pdf,.txt,.md,.csv,.json,.doc,.docx,.png,.jpg,.jpeg,.webp,.mp3,.wav"
          className="hidden"
          onChange={async (e) => {
            const files = Array.from(e.target.files ?? []);
            e.target.value = "";
            for (const f of files) await handleUpload(f);
          }}
        />
        <p className="text-sm text-muted-foreground mb-2">Drag &amp; drop files here, or use the buttons below.</p>
        <p className="text-xs text-muted-foreground mb-3">Maximum {VAULT_UPLOAD_LIMIT_LABEL}. PDF, TXT, MD, CSV, JSON, DOC/DOCX, images and audio. Use text-based PDFs so Lore can read their contents.</p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="glass" disabled={uploading} onClick={() => fileRef.current?.click()}>
            {uploading ? "Uploading…" : "Upload file"}
          </Button>
          <Button size="sm" variant="glass" disabled={searching} onClick={handleWebSearch}>
            {searching ? (
              <>
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" aria-hidden="true" />
                <span aria-live="polite">{SEARCH_PHRASES[searchPhraseIdx]}</span>
              </>
            ) : (
              "Search web for sources"
            )}
          </Button>
        </div>
      </div>

      </div></details></>}

      {pending.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground">Pending review ({pending.length})</h3>
          {!reviewOnly && pendingPageCount > 1 && <div className="flex items-center justify-between gap-2"><Button type="button" size="sm" variant="glass" aria-label="Previous pending page" disabled={currentPendingPage === 0} onClick={() => setPendingPage(currentPendingPage - 1)}>Previous</Button><span className="text-xs text-muted-foreground">{currentPendingPage + 1} / {pendingPageCount}</span><Button type="button" size="sm" variant="glass" aria-label="Next pending page" disabled={currentPendingPage === pendingPageCount - 1} onClick={() => setPendingPage(currentPendingPage + 1)}>Next</Button></div>}
          {visiblePending.map(s => (
            <SourceCard key={s.id} source={{ ...s, contributorName: contributorNames.has(s.id) ? contributorNames.get(s.id) : s.contributorName }} showActions
              onApprove={handleApprove} onReject={handleReject}
              onDelete={handleDelete} onTypeChange={handleTypeChange} />
          ))}
        </div>
      )}

      {approved.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-foreground">Approved sources ({approved.length})</h3>
          {!reviewOnly && <Input aria-label="Search saved sources" placeholder="Search by title or website…" value={sourceQuery} onChange={e => setSourceQuery(e.target.value)} className="text-foreground" />}
          {!reviewOnly && <div className="flex flex-wrap items-center justify-between gap-2 py-1" aria-label="Source pages">
            <p role="status" className="text-xs text-muted-foreground">{filteredApproved.length ? `${currentPage * 5 + 1}–${Math.min(currentPage * 5 + 5, filteredApproved.length)} of ${filteredApproved.length} ${filteredApproved.length === 1 ? 'source' : 'sources'}` : 'No matching sources'}</p>
            <div className="flex items-center gap-2"><Button type="button" size="sm" variant="glass" aria-label="Previous source page" disabled={currentPage === 0} onClick={() => setSourcePage(currentPage - 1)}>Previous</Button><span className="text-xs text-muted-foreground">{currentPage + 1} / {pageCount}</span><Button type="button" size="sm" variant="glass" aria-label="Next source page" disabled={currentPage >= pageCount - 1} onClick={() => setSourcePage(currentPage + 1)}>Next</Button></div>
          </div>}

          {/* Type filter chips */}
          {uniqueTypes.length > 1 && (
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setTypeFilter(null)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  typeFilter === null
                    ? "button-pink bg-highlightpink text-black"
                    : "glass-subtle text-muted-foreground hover:text-black dark:hover:text-white"
                }`}
              >
                All ({approved.length})
              </button>
              {uniqueTypes.map((t) => {
                const colors = SOURCE_TYPE_COLORS[t as SourceType] ?? SOURCE_TYPE_COLORS.article;
                const isActive = typeFilter === t;
                return (
                  <button
                    key={t}
                    onClick={() => setTypeFilter(isActive ? null : t)}
                    className={`px-3 py-1 rounded-full text-xs font-medium capitalize transition-colors border ${
                      isActive
                        ? `${colors.bg} ${colors.text} ${colors.border}`
                        : "glass-subtle text-muted-foreground hover:text-black dark:hover:text-white border-transparent"
                    }`}
                  >
                    {t} ({typeCounts[t]})
                  </button>
                );
              })}
            </div>
          )}

          {/* Bulk-select controls */}
          {!reviewOnly && <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={selectedIds.size === filteredApproved.length && filteredApproved.length > 0}
                onChange={selectAllApproved}
                className="h-4 w-4 rounded border-gray-300 text-pastypink focus:ring-pastypink"
              />
              Select all {filteredApproved.length} matching {filteredApproved.length === 1 ? 'source' : 'sources'}
            </label>
            {selectedIds.size > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleBulkDelete}
                disabled={deleting}
                className="text-red-500 border-red-200 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950 text-xs h-7"
              >
                {deleting ? "Deleting…" : `Delete ${selectedIds.size} selected`}
              </Button>
            )}
          </div>

          }

          {visibleApproved.map(s => (
            <div key={s.id} className="space-y-2"><SourceCard source={{ ...s, contributorName: contributorNames.has(s.id) ? contributorNames.get(s.id) : s.contributorName }} showActions={false}
              onDelete={handleDelete} onTypeChange={handleTypeChange}
              selected={!reviewOnly && selectedIds.has(s.id)} onSelect={reviewOnly ? undefined : toggleSelect} />
              {canPublishSources && s.status === "approved" && <SourcePublicationControl key={`${s.id}:${s.updatedAt}:${s.publication}`} source={s} />}
            </div>
          ))}
        </div>
      )}

      {pending.length === 0 && approved.length === 0 && (
        <p className="text-sm text-muted-foreground italic">{reviewOnly ? 'No website or music links to review.' : 'Nothing in your Lore yet. Upload a file or search the web to get started.'}</p>
      )}
    </div>
  );
}
