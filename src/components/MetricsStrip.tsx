import { ExternalLink } from 'lucide-react';
import { formatUpdatedDate, GITHUB_REPO_URL } from '../utils/dataset';

interface MetricsStripProps {
  totalCount: number;
  checkedCount: number;
  filteredCount: number;
  filteredCheckedCount: number;
  destinationCount: number;
  exploredDestinationCount: number;
  updatedAt: string;
  videoCount: number;
}

export function MetricsStrip({
  totalCount,
  checkedCount,
  filteredCount,
  filteredCheckedCount,
  destinationCount,
  exploredDestinationCount,
  updatedAt,
  videoCount,
}: MetricsStripProps) {
  const percent = totalCount > 0 ? Math.round((checkedCount / totalCount) * 100) : 0;
  const filteredRemaining = filteredCount - filteredCheckedCount;

  return (
    <section
      aria-label="Checklist overview"
      className="grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x dark:divide-slate-800 dark:border-slate-800 dark:bg-[#111827]"
    >
      {/* Completion progress */}
      <div className="px-5 py-4 sm:border-b sm:border-r sm:border-slate-200 lg:border-b-0 lg:border-r-0 dark:sm:border-slate-800">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Checklist Progress
          </span>
          <span className="font-mono text-xs font-medium tabular-nums text-emerald-700 dark:text-emerald-400">
            {percent}%
          </span>
        </div>
        <div className="mt-1.5 flex items-baseline gap-1.5">
          <span className="font-display text-2xl font-semibold tracking-tight tabular-nums text-slate-950 dark:text-white">
            {checkedCount}
          </span>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            / {totalCount} checked
          </span>
        </div>
        <div
          className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Overall checklist completion"
        >
          <div
            className="h-full rounded-full bg-emerald-600 transition-transform duration-200 origin-left dark:bg-emerald-500"
            style={{ transform: `scaleX(${percent / 100})` }}
          />
        </div>
      </div>

      {/* Destinations */}
      <div className="px-5 py-4 sm:border-b sm:border-slate-200 lg:border-b-0 dark:sm:border-slate-800">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Destinations &amp; Lists
        </span>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="font-display text-2xl font-semibold tracking-tight tabular-nums text-slate-950 dark:text-white">
            {destinationCount}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">sections</span>
        </div>
        <p className="mt-2 text-xs text-slate-500 tabular-nums dark:text-slate-400">
          {exploredDestinationCount} with checked items
        </p>
      </div>

      {/* Filtered View */}
      <div className="px-5 py-4 sm:border-r sm:border-slate-200 lg:border-r-0 dark:sm:border-slate-800">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Current View
        </span>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="font-display text-2xl font-semibold tracking-tight tabular-nums text-slate-950 dark:text-white">
            {filteredCount}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {filteredCount === 1 ? 'entry' : 'entries'}
          </span>
        </div>
        <p className="mt-2 text-xs text-slate-500 tabular-nums dark:text-slate-400">
          {filteredRemaining} remaining · {filteredCheckedCount} checked
        </p>
      </div>

      {/* Source & Freshness */}
      <div className="px-5 py-4">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Dataset Source
        </span>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="font-display text-lg font-semibold tracking-tight tabular-nums text-slate-950 dark:text-white">
            {formatUpdatedDate(updatedAt)}
          </span>
        </div>
        <div className="mt-2 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="tabular-nums">{videoCount} reels</span>
          <span aria-hidden="true">·</span>
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-slate-700 underline-offset-2 hover:text-blue-700 hover:underline dark:text-slate-300 dark:hover:text-blue-400"
          >
            <span>GitHub repo</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
