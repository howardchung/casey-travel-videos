import { useRef } from 'react';
import {
  Check,
  CheckCircle2,
  Circle,
  Download,
  Layers,
  Moon,
  Star,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import type { DestinationSummary, StatusFilter } from '../types';

interface SidebarProps {
  destinations: DestinationSummary[];
  destinationCheckedCounts: Record<string, number>;
  selectedDestination: string | null;
  onSelectDestination: (destination: string | null) => void;
  statusFilter: StatusFilter;
  onSelectStatusFilter: (status: StatusFilter) => void;
  totalCount: number;
  checkedCount: number;
  starredCount: number;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onExportBackup: () => void;
  onImportBackup: (fileContent: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  destinations,
  destinationCheckedCounts,
  selectedDestination,
  onSelectDestination,
  statusFilter,
  onSelectStatusFilter,
  totalCount,
  checkedCount,
  starredCount,
  darkMode,
  onToggleDarkMode,
  onExportBackup,
  onImportBackup,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const remainingCount = totalCount - checkedCount;
  const placeDestinations = destinations.filter((d) => !d.isThemeSection);
  const themeSections = destinations.filter((d) => d.isThemeSection);

  const handlePrimaryClick = (filter: StatusFilter) => {
    onSelectDestination(null);
    onSelectStatusFilter(filter);
    onCloseMobile();
  };

  const handleDestinationClick = (name: string) => {
    if (selectedDestination === name) {
      onSelectDestination(null);
    } else {
      onSelectDestination(name);
    }
    onCloseMobile();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportBackup(reader.result);
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const primaryItems: Array<{
    key: StatusFilter;
    label: string;
    count: number;
    icon: typeof Layers;
  }> = [
    { key: 'all', label: 'All Videos', count: totalCount, icon: Layers },
    { key: 'unchecked', label: 'Remaining', count: remainingCount, icon: Circle },
    { key: 'checked', label: 'Checked Off', count: checkedCount, icon: CheckCircle2 },
    { key: 'starred', label: 'Starred', count: starredCount, icon: Star },
  ];

  const renderDestinationRow = (dest: DestinationSummary) => {
    const isActive = selectedDestination === dest.name;
    const done = destinationCheckedCounts[dest.name] ?? 0;
    const allDone = done > 0 && done === dest.count;

    return (
      <button
        key={dest.name}
        type="button"
        onClick={() => handleDestinationClick(dest.name)}
        className={`group flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 ${
          isActive
            ? 'bg-blue-50 font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
            : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
        }`}
      >
        <span className="truncate">{dest.name}</span>
        <span className="flex shrink-0 items-center gap-1.5 font-mono text-xs tabular-nums">
          {allDone && (
            <Check
              className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
              aria-label="Destination completed"
            />
          )}
          <span
            className={
              isActive
                ? 'text-blue-700 dark:text-blue-300'
                : done > 0
                  ? 'text-slate-700 dark:text-slate-300'
                  : 'text-slate-400 dark:text-slate-500'
            }
          >
            {done > 0 ? `${done}/${dest.count}` : dest.count}
          </span>
        </span>
      </button>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white dark:bg-[#111827]">
      {/* Brand header */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
        <button
          type="button"
          onClick={() => handlePrimaryClick('all')}
          className="font-display text-[15px] font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded dark:text-white"
        >
          Casey Travel Videos
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable nav */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <nav aria-label="Library views" className="space-y-0.5">
          {primaryItems.map((item) => {
            const Icon = item.icon;
            const isActive = selectedDestination === null && statusFilter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handlePrimaryClick(item.key)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:focus-visible:ring-blue-400 ${
                  isActive
                    ? 'bg-slate-900 font-medium text-white dark:bg-slate-100 dark:text-slate-950'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
                  <span className="truncate whitespace-nowrap">{item.label}</span>
                </span>
                <span
                  className={`font-mono text-xs tabular-nums ${
                    isActive
                      ? 'text-slate-300 dark:text-slate-600'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </nav>

        <div>
          <div className="mb-1.5 flex items-center justify-between px-2.5">
            <h2 className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Destinations
            </h2>
            <span className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
              {placeDestinations.length}
            </span>
          </div>
          <div className="space-y-0.5">{placeDestinations.map(renderDestinationRow)}</div>
        </div>

        {themeSections.length > 0 && (
          <div>
            <div className="mb-1.5 flex items-center justify-between px-2.5">
              <h2 className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Themes &amp; Lists
              </h2>
              <span className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                {themeSections.length}
              </span>
            </div>
            <div className="space-y-0.5">{themeSections.map(renderDestinationRow)}</div>
          </div>
        )}
      </div>

      {/* Footer actions */}
      <div className="shrink-0 border-t border-slate-200 p-3 dark:border-slate-800">
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Import checklist backup JSON"
        />
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onExportBackup}
              title="Export checklist & notes as JSON"
              className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Import checklist & notes JSON"
              className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Import</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            title={darkMode ? 'Light mode' : 'Dark mode'}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 shrink-0 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed rail */}
      <aside className="hidden w-[264px] shrink-0 border-r border-slate-200 lg:block dark:border-slate-800">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full w-[280px] max-w-[85vw] border-r border-slate-200 shadow-xl dark:border-slate-800">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
