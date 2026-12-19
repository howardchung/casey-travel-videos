import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  CheckCheck,
  LayoutGrid,
  Menu,
  RefreshCw,
  RotateCcw,
  Search,
  Table2,
  X,
} from 'lucide-react';
import bundledDataset from './data/travel-videos.json';
import { MetricsStrip } from './components/MetricsStrip';
import { Sidebar } from './components/Sidebar';
import { VideoCards } from './components/VideoCards';
import { VideoDetailDrawer } from './components/VideoDetailDrawer';
import { VideoTable } from './components/VideoTable';
import { useChecklistState } from './hooks/useChecklistState';
import type {
  RawDataset,
  SortDirection,
  SortField,
  StatusFilter,
  TravelVideo,
  ViewMode,
} from './types';
import {
  fetchLatestDatasetFromGitHub,
  formatTagLabel,
  normalizeDataset,
} from './utils/dataset';

const DATASET_CACHE_KEY = 'ctv_cached_dataset_v1';
const VIEW_PREFS_KEY = 'ctv_view_prefs_v1';

interface ViewPrefs {
  viewMode: ViewMode;
  sortField: SortField;
  sortDirection: SortDirection;
}

function loadCachedRawDataset(): RawDataset {
  try {
    const cached = localStorage.getItem(DATASET_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached) as RawDataset;
      if (parsed && Array.isArray(parsed.videos) && parsed.videos.length > 0) {
        // Prefer whichever dataset is newer between cached and bundled
        const cachedTime = Date.parse(parsed.updated_at || '');
        const bundledTime = Date.parse((bundledDataset as RawDataset).updated_at || '');
        if (!Number.isNaN(cachedTime) && (Number.isNaN(bundledTime) || cachedTime >= bundledTime)) {
          return parsed;
        }
      }
    }
  } catch {
    // Fall back to bundled snapshot
  }
  return bundledDataset as RawDataset;
}

function loadViewPrefs(): ViewPrefs {
  try {
    const raw = localStorage.getItem(VIEW_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ViewPrefs>;
      return {
        viewMode: parsed.viewMode === 'cards' ? 'cards' : 'table',
        sortField: parsed.sortField ?? 'number',
        sortDirection: parsed.sortDirection === 'desc' ? 'desc' : 'asc',
      };
    }
  } catch {
    // Default preferences
  }
  return { viewMode: 'table', sortField: 'number', sortDirection: 'asc' };
}

function getInitialDarkMode(): boolean {
  if (typeof document !== 'undefined') {
    return document.documentElement.classList.contains('dark');
  }
  return false;
}

export default function App() {
  const [rawDataset, setRawDataset] = useState<RawDataset>(loadCachedRawDataset);
  const [darkMode, setDarkMode] = useState<boolean>(getInitialDarkMode);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const initialPrefs = useMemo(loadViewPrefs, []);
  const [viewMode, setViewMode] = useState<ViewMode>(initialPrefs.viewMode);
  const [sortField, setSortField] = useState<SortField>(initialPrefs.sortField);
  const [sortDirection, setSortDirection] = useState<SortDirection>(initialPrefs.sortDirection);

  const [selectedDestination, setSelectedDestination] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);

  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState<{ type: 'info' | 'error'; text: string } | null>(null);

  const checklist = useChecklistState();
  const dataset = useMemo(() => normalizeDataset(rawDataset), [rawDataset]);

  // Persist view preferences
  useEffect(() => {
    try {
      const prefs: ViewPrefs = { viewMode, sortField, sortDirection };
      localStorage.setItem(VIEW_PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage errors
    }
  }, [viewMode, sortField, sortDirection]);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('ctv_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [darkMode]);

  // Auto-dismiss info notices after 4 seconds
  useEffect(() => {
    if (!notice || notice.type === 'error') return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // Derived counts across entire dataset
  const { totalCheckedCount, totalStarredCount, destinationCheckedCounts, exploredDestinations } =
    useMemo(() => {
      let checked = 0;
      let starred = 0;
      const destChecked: Record<string, number> = {};

      for (const video of dataset.videos) {
        if (checklist.checkedMap[video.id]) {
          checked += 1;
          destChecked[video.destination] = (destChecked[video.destination] ?? 0) + 1;
        }
        if (checklist.starredMap[video.id]) {
          starred += 1;
        }
      }

      return {
        totalCheckedCount: checked,
        totalStarredCount: starred,
        destinationCheckedCounts: destChecked,
        exploredDestinations: Object.keys(destChecked).length,
      };
    }, [dataset.videos, checklist.checkedMap, checklist.starredMap]);

  // Filter and sort videos
  const filteredAndSortedVideos = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const tokens = query ? query.split(/\s+/).filter(Boolean) : [];

    const filtered = dataset.videos.filter((video) => {
      if (selectedDestination && video.destination !== selectedDestination) {
        return false;
      }

      if (statusFilter === 'checked' && !checklist.checkedMap[video.id]) {
        return false;
      }
      if (statusFilter === 'unchecked' && checklist.checkedMap[video.id]) {
        return false;
      }
      if (statusFilter === 'starred' && !checklist.starredMap[video.id]) {
        return false;
      }

      if (selectedCategory !== 'all' && !video.typeTags.includes(selectedCategory)) {
        return false;
      }

      if (tokens.length > 0) {
        const noteText = (checklist.notesMap[video.id] ?? '').toLowerCase();
        for (const token of tokens) {
          if (!video.searchText.includes(token) && !noteText.includes(token)) {
            return false;
          }
        }
      }

      return true;
    });

    const dir = sortDirection === 'asc' ? 1 : -1;

    return [...filtered].sort((a, b) => {
      let cmp = 0;

      switch (sortField) {
        case 'number': {
          const aNum = a.number ?? Number.MAX_SAFE_INTEGER;
          const bNum = b.number ?? Number.MAX_SAFE_INTEGER;
          cmp = aNum - bNum;
          break;
        }
        case 'sentDate': {
          const aTime = a.sentTimestamp ?? -1;
          const bTime = b.sentTimestamp ?? -1;
          if (a.sentTimestamp === null && b.sentTimestamp === null) {
            cmp = 0;
          } else if (a.sentTimestamp === null) {
            return 1; // Keep undated entries at bottom regardless of sort direction
          } else if (b.sentTimestamp === null) {
            return -1;
          } else {
            cmp = aTime - bTime;
          }
          break;
        }
        case 'title': {
          cmp = a.title.localeCompare(b.title);
          break;
        }
        case 'destination': {
          cmp = a.destination.localeCompare(b.destination);
          break;
        }
        case 'author': {
          const aAuth = a.author ?? '';
          const bAuth = b.author ?? '';
          if (!aAuth && !bAuth) cmp = 0;
          else if (!aAuth) return 1;
          else if (!bAuth) return -1;
          else cmp = aAuth.localeCompare(bAuth);
          break;
        }
        case 'status': {
          const aDone = checklist.checkedMap[a.id] ? 1 : 0;
          const bDone = checklist.checkedMap[b.id] ? 1 : 0;
          cmp = aDone - bDone;
          break;
        }
      }

      if (cmp !== 0) return cmp * dir;
      return a.docIndex - b.docIndex;
    });
  }, [
    dataset.videos,
    selectedDestination,
    statusFilter,
    selectedCategory,
    searchQuery,
    sortField,
    sortDirection,
    checklist.checkedMap,
    checklist.starredMap,
    checklist.notesMap,
  ]);

  const filteredCheckedCount = useMemo(
    () => filteredAndSortedVideos.filter((v) => Boolean(checklist.checkedMap[v.id])).length,
    [filteredAndSortedVideos, checklist.checkedMap]
  );

  const selectedIndex = useMemo(() => {
    if (!selectedVideoId) return -1;
    return filteredAndSortedVideos.findIndex((v) => v.id === selectedVideoId);
  }, [filteredAndSortedVideos, selectedVideoId]);

  const selectedVideo: TravelVideo | null = useMemo(() => {
    if (!selectedVideoId) return null;
    if (selectedIndex >= 0) return filteredAndSortedVideos[selectedIndex];
    return dataset.videos.find((v) => v.id === selectedVideoId) ?? null;
  }, [selectedVideoId, selectedIndex, filteredAndSortedVideos, dataset.videos]);

  const handleSortColumn = useCallback(
    (field: SortField) => {
      if (sortField === field) {
        setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
      } else {
        setSortField(field);
        setSortDirection(field === 'sentDate' ? 'desc' : 'asc');
      }
    },
    [sortField]
  );

  const handleSyncGitHub = useCallback(async () => {
    setSyncing(true);
    setNotice(null);
    try {
      const latest = await fetchLatestDatasetFromGitHub();
      setRawDataset(latest);
      try {
        localStorage.setItem(DATASET_CACHE_KEY, JSON.stringify(latest));
      } catch {
        // Ignore storage error
      }
      setNotice({
        type: 'info',
        text: `Synced ${latest.videos.length} entries from GitHub.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text:
          err instanceof Error
            ? `Could not sync from GitHub (${err.message}). Showing saved snapshot.`
            : 'Could not sync from GitHub. Showing saved snapshot.',
      });
    } finally {
      setSyncing(false);
    }
  }, []);

  const handleImportBackup = useCallback(
    (content: string) => {
      const result = checklist.importBackup(content);
      if (result.ok) {
        setNotice({ type: 'info', text: 'Checklist and notes imported.' });
      } else {
        setNotice({ type: 'error', text: result.error ?? 'Import failed.' });
      }
    },
    [checklist]
  );

  const hasActiveFilters =
    selectedDestination !== null ||
    statusFilter !== 'all' ||
    selectedCategory !== 'all' ||
    searchQuery.trim().length > 0;

  const resetAllFilters = () => {
    setSelectedDestination(null);
    setStatusFilter('all');
    setSelectedCategory('all');
    setSearchQuery('');
  };

  const uncheckedVisibleIds = useMemo(
    () =>
      filteredAndSortedVideos
        .filter((v) => !checklist.checkedMap[v.id])
        .map((v) => v.id),
    [filteredAndSortedVideos, checklist.checkedMap]
  );

  const checkedVisibleIds = useMemo(
    () =>
      filteredAndSortedVideos
        .filter((v) => Boolean(checklist.checkedMap[v.id]))
        .map((v) => v.id),
    [filteredAndSortedVideos, checklist.checkedMap]
  );

  const statusLabels: Record<StatusFilter, string> = {
    all: 'All Videos',
    unchecked: 'Remaining',
    checked: 'Checked Off',
    starred: 'Starred',
  };

  const breadcrumbRoot = selectedDestination ? 'Destinations' : 'Library';
  const breadcrumbLeaf = selectedDestination ?? statusLabels[statusFilter];

  return (
    <div className="flex min-h-screen bg-[#F8F9FA] text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100">
      {/* Left Navigation Sidebar */}
      <Sidebar
        destinations={dataset.destinations}
        destinationCheckedCounts={destinationCheckedCounts}
        selectedDestination={selectedDestination}
        onSelectDestination={setSelectedDestination}
        statusFilter={statusFilter}
        onSelectStatusFilter={setStatusFilter}
        totalCount={dataset.videos.length}
        checkedCount={totalCheckedCount}
        starredCount={totalStarredCount}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        onExportBackup={checklist.exportBackup}
        onImportBackup={handleImportBackup}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar (Breadcrumb + 1 primary action) */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6 dark:border-slate-800 dark:bg-[#111827]/95">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-950 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-slate-500 transition-colors hover:text-slate-950 whitespace-nowrap shrink-0 dark:text-slate-400 dark:hover:text-white"
              >
                {breadcrumbRoot}
              </button>
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                /
              </span>
              <span className="truncate font-display font-semibold text-slate-950 dark:text-white">
                {breadcrumbLeaf}
              </span>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleSyncGitHub}
              disabled={syncing}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-slate-900 px-3.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{syncing ? 'Syncing…' : 'Sync from GitHub'}</span>
            </button>
          </div>
        </header>

        {/* Main Workspace Viewport */}
        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6 space-y-5">
          {/* Inline Feedback Notice */}
          {notice && (
            <div
              role="status"
              className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-xs ${
                notice.type === 'error'
                  ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300'
                  : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-200'
              }`}
            >
              <span>{notice.text}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label="Dismiss notification"
                className="inline-flex h-7 w-7 items-center justify-center rounded text-current opacity-60 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Overview Metrics Strip */}
          <MetricsStrip
            totalCount={dataset.videos.length}
            checkedCount={totalCheckedCount}
            filteredCount={filteredAndSortedVideos.length}
            filteredCheckedCount={filteredCheckedCount}
            destinationCount={dataset.destinations.length}
            exploredDestinationCount={exploredDestinations}
            updatedAt={dataset.updatedAt}
            videoCount={dataset.videoCount}
          />

          {/* Interactive Search, Filter & Sort Toolbar */}
          <section
            aria-label="Filter and sort controls"
            className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
          >
            {/* Left: Search + Status Segmented Filter */}
            <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative flex-1 sm:max-w-sm">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search videos, transcripts, places, notes…"
                  aria-label="Search travel videos"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-400"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div
                className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-800 dark:bg-slate-900"
                role="group"
                aria-label="Filter by completion status"
              >
                {(['all', 'unchecked', 'checked'] as const).map((status) => {
                  const active = statusFilter === status;
                  const label =
                    status === 'all' ? 'All' : status === 'unchecked' ? 'Remaining' : 'Checked';
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`h-8 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                        active
                          ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                          : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Category, Sort, Direction, View Mode */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                aria-label="Filter by category"
                className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-200"
              >
                <option value="all">All categories</option>
                {dataset.typeTags.map(({ tag, count }) => (
                  <option key={tag} value={tag}>
                    {formatTagLabel(tag)} ({count})
                  </option>
                ))}
              </select>

              <div className="inline-flex items-center">
                <select
                  value={sortField}
                  onChange={(e) => {
                    const next = e.target.value as SortField;
                    setSortField(next);
                    if (next === 'sentDate') setSortDirection('desc');
                    else setSortDirection('asc');
                  }}
                  aria-label="Sort videos by"
                  className="h-10 rounded-l-lg border border-slate-200 bg-white pl-3 pr-2 text-xs font-medium text-slate-700 focus:z-10 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-200"
                >
                  <option value="number">Sort: Doc order (#)</option>
                  <option value="sentDate">Sort: Date sent</option>
                  <option value="title">Sort: Title</option>
                  <option value="destination">Sort: Destination</option>
                  <option value="author">Sort: Author</option>
                  <option value="status">Sort: Checklist status</option>
                </select>
                <button
                  type="button"
                  onClick={() => setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
                  aria-label={
                    sortDirection === 'asc'
                      ? 'Ascending order — click to reverse'
                      : 'Descending order — click to reverse'
                  }
                  title={sortDirection === 'asc' ? 'Ascending' : 'Descending'}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-r-lg border border-l-0 border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-950 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  {sortDirection === 'asc' ? (
                    <ArrowUpNarrowWide className="h-4 w-4" />
                  ) : (
                    <ArrowDownWideNarrow className="h-4 w-4" />
                  )}
                </button>
              </div>

              {/* View Mode Switch */}
              <div
                className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-800 dark:bg-slate-900"
                role="group"
                aria-label="View layout"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  aria-label="Table view"
                  aria-pressed={viewMode === 'table'}
                  className={`inline-flex h-8 w-9 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    viewMode === 'table'
                      ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <Table2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  aria-label="Card grid view"
                  aria-pressed={viewMode === 'cards'}
                  className={`inline-flex h-8 w-9 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    viewMode === 'cards'
                      ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
              </div>
            </div>
          </section>

          {/* Contextual Bulk Actions & Active Filter Summary */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-2">
              <span className="tabular-nums">
                Showing <strong className="font-medium text-slate-800 dark:text-slate-200">{filteredAndSortedVideos.length}</strong> of{' '}
                {dataset.videos.length} entries
              </span>
              {selectedDestination && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-700 dark:text-slate-300">{selectedDestination}</span>
                </>
              )}
              {selectedCategory !== 'all' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-700 dark:text-slate-300">
                    {formatTagLabel(selectedCategory)}
                  </span>
                </>
              )}
              {hasActiveFilters && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="font-medium text-blue-700 hover:underline dark:text-blue-400"
                  >
                    Reset filters
                  </button>
                </>
              )}
            </div>

            {filteredAndSortedVideos.length > 0 && (
              <div className="flex items-center gap-3">
                {uncheckedVisibleIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      checklist.bulkSetChecked(
                        uncheckedVisibleIds,
                        true,
                        `Checked off ${uncheckedVisibleIds.length} ${
                          uncheckedVisibleIds.length === 1 ? 'video' : 'videos'
                        }`
                      )
                    }
                    className="inline-flex items-center gap-1.5 font-medium text-slate-600 transition-colors hover:text-slate-950 whitespace-nowrap dark:text-slate-400 dark:hover:text-white"
                  >
                    <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="tabular-nums">
                      Check visible ({uncheckedVisibleIds.length})
                    </span>
                  </button>
                )}
                {checkedVisibleIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      checklist.bulkSetChecked(
                        checkedVisibleIds,
                        false,
                        `Unchecked ${checkedVisibleIds.length} ${
                          checkedVisibleIds.length === 1 ? 'video' : 'videos'
                        }`
                      )
                    }
                    className="inline-flex items-center gap-1.5 font-medium text-slate-500 transition-colors hover:text-slate-950 whitespace-nowrap dark:text-slate-400 dark:hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="tabular-nums">
                      Uncheck visible ({checkedVisibleIds.length})
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Bulk Action Undo Bar */}
          {checklist.undoState && (
            <div
              role="status"
              className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-200"
            >
              <span>{checklist.undoState.label}.</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={checklist.undoLastBulk}
                  className="font-semibold text-blue-700 hover:underline dark:text-blue-400"
                >
                  Undo
                </button>
                <button
                  type="button"
                  onClick={checklist.dismissUndo}
                  aria-label="Dismiss undo notice"
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Data Display or Empty State */}
          {filteredAndSortedVideos.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-16 text-center dark:border-slate-800 dark:bg-[#111827]">
              <h2 className="font-display text-base font-semibold text-slate-950 dark:text-white">
                {statusFilter === 'checked' && totalCheckedCount === 0
                  ? 'No videos checked off yet'
                  : statusFilter === 'starred' && totalStarredCount === 0
                    ? 'No starred videos yet'
                    : statusFilter === 'unchecked' && totalCheckedCount === dataset.videos.length
                      ? 'Every video has been checked off'
                      : 'No videos match your filters'}
              </h2>
              <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
                {statusFilter === 'checked' && totalCheckedCount === 0
                  ? 'Use the checkbox beside any video to track what you have watched or added to a trip.'
                  : statusFilter === 'starred' && totalStarredCount === 0
                    ? 'Click the star icon on any recommendation to bookmark favorites for quick access.'
                    : 'Try adjusting your search query, category filter, or selected destination.'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="mt-5 inline-flex h-10 items-center rounded-lg bg-slate-900 px-4 text-xs font-medium text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : viewMode === 'table' ? (
            <VideoTable
              videos={filteredAndSortedVideos}
              checkedMap={checklist.checkedMap}
              starredMap={checklist.starredMap}
              notesMap={checklist.notesMap}
              selectedVideoId={selectedVideoId}
              sortField={sortField}
              sortDirection={sortDirection}
              onSort={handleSortColumn}
              onToggleChecked={checklist.toggleChecked}
              onToggleStarred={checklist.toggleStarred}
              onSelectVideo={(video) => setSelectedVideoId(video.id)}
            />
          ) : (
            <VideoCards
              videos={filteredAndSortedVideos}
              checkedMap={checklist.checkedMap}
              starredMap={checklist.starredMap}
              notesMap={checklist.notesMap}
              selectedVideoId={selectedVideoId}
              onToggleChecked={checklist.toggleChecked}
              onToggleStarred={checklist.toggleStarred}
              onSelectVideo={(video) => setSelectedVideoId(video.id)}
            />
          )}
        </main>
      </div>

      {/* Detail Inspector Slide-Over Drawer */}
      <VideoDetailDrawer
        video={selectedVideo}
        checkedAt={selectedVideo ? checklist.checkedMap[selectedVideo.id] : undefined}
        starred={selectedVideo ? Boolean(checklist.starredMap[selectedVideo.id]) : false}
        note={selectedVideo ? checklist.notesMap[selectedVideo.id] ?? '' : ''}
        currentIndex={selectedIndex >= 0 ? selectedIndex : 0}
        totalInList={Math.max(filteredAndSortedVideos.length, 1)}
        onClose={() => setSelectedVideoId(null)}
        onPrev={() => {
          if (selectedIndex > 0) {
            setSelectedVideoId(filteredAndSortedVideos[selectedIndex - 1].id);
          }
        }}
        onNext={() => {
          if (selectedIndex >= 0 && selectedIndex < filteredAndSortedVideos.length - 1) {
            setSelectedVideoId(filteredAndSortedVideos[selectedIndex + 1].id);
          }
        }}
        onToggleChecked={checklist.toggleChecked}
        onToggleStarred={checklist.toggleStarred}
        onChangeNote={checklist.setNote}
      />
    </div>
  );
}
