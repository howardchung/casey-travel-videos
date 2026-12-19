import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ExternalLink,
  FileText,
  Star,
} from 'lucide-react';
import type { SortDirection, SortField, TravelVideo } from '../types';
import { formatTagLabel } from '../utils/dataset';

interface VideoTableProps {
  videos: TravelVideo[];
  checkedMap: Record<string, string>;
  starredMap: Record<string, boolean>;
  notesMap: Record<string, string>;
  selectedVideoId: string | null;
  sortField: SortField;
  sortDirection: SortDirection;
  onSort: (field: SortField) => void;
  onToggleChecked: (id: string) => void;
  onToggleStarred: (id: string) => void;
  onSelectVideo: (video: TravelVideo) => void;
}

export function VideoTable({
  videos,
  checkedMap,
  starredMap,
  notesMap,
  selectedVideoId,
  sortField,
  sortDirection,
  onSort,
  onToggleChecked,
  onToggleStarred,
  onSelectVideo,
}: VideoTableProps) {
  const renderSortHeader = (label: string, field: SortField, alignRight = false) => {
    const active = sortField === field;
    const Icon = active
      ? sortDirection === 'asc'
        ? ArrowUp
        : ArrowDown
      : ArrowUpDown;

    return (
      <button
        type="button"
        onClick={() => onSort(field)}
        className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded ${
          alignRight ? 'ml-auto flex-row-reverse' : ''
        } ${
          active
            ? 'text-slate-950 dark:text-white'
            : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
        }`}
      >
        <span>{label}</span>
        <Icon
          className={`h-3.5 w-3.5 shrink-0 ${
            active ? 'text-blue-600 dark:text-blue-400' : 'opacity-45'
          }`}
          aria-hidden="true"
        />
      </button>
    );
  };

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/50">
              <th scope="col" className="w-12 py-3 pl-3 pr-1 text-center">
                {renderSortHeader('Done', 'status')}
              </th>
              <th scope="col" className="w-14 px-2 py-3 text-right">
                {renderSortHeader('#', 'number', true)}
              </th>
              <th scope="col" className="min-w-[280px] px-3 py-3">
                {renderSortHeader('Video', 'title')}
              </th>
              <th scope="col" className="hidden min-w-[160px] px-3 py-3 md:table-cell">
                {renderSortHeader('Destination', 'destination')}
              </th>
              <th scope="col" className="hidden min-w-[140px] px-3 py-3 xl:table-cell">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Category
                </span>
              </th>
              <th scope="col" className="hidden min-w-[130px] px-3 py-3 lg:table-cell">
                {renderSortHeader('Author', 'author')}
              </th>
              <th scope="col" className="hidden w-28 px-3 py-3 text-right sm:table-cell">
                {renderSortHeader('Sent', 'sentDate', true)}
              </th>
              <th scope="col" className="w-20 py-3 pl-2 pr-3 text-right">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {videos.map((video) => {
              const checked = Boolean(checkedMap[video.id]);
              const starred = Boolean(starredMap[video.id]);
              const hasNote = Boolean(notesMap[video.id]);
              const isSelected = selectedVideoId === video.id;

              return (
                <tr
                  key={video.id}
                  onClick={() => onSelectVideo(video)}
                  className={`group cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-blue-50/70 dark:bg-blue-500/10'
                      : checked
                        ? 'bg-slate-50/40 hover:bg-slate-50 dark:bg-slate-900/20 dark:hover:bg-slate-800/40'
                        : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/40'
                  }`}
                >
                  {/* Checkbox */}
                  <td
                    className="py-2 pl-2 pr-1 text-center align-middle"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      aria-label={
                        checked ? `Uncheck ${video.title}` : `Check off ${video.title}`
                      }
                      onClick={() => onToggleChecked(video.id)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:hover:bg-slate-800 dark:focus-visible:ring-blue-400"
                    >
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded border transition-colors ${
                          checked
                            ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-slate-950'
                            : 'border-slate-300 bg-white group-hover:border-slate-400 dark:border-slate-600 dark:bg-slate-900 dark:group-hover:border-slate-500'
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                      </span>
                    </button>
                  </td>

                  {/* Number */}
                  <td className="px-2 py-3 text-right align-top font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500">
                    <span className="inline-block pt-0.5">
                      {video.number !== null ? video.number : '—'}
                    </span>
                  </td>

                  {/* Title + Summary */}
                  <td className="px-3 py-3 align-top">
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-sm font-medium leading-snug ${
                              checked
                                ? 'text-slate-400 line-through dark:text-slate-500'
                                : 'text-slate-950 dark:text-slate-100'
                            }`}
                          >
                            {video.title}
                          </span>
                          {hasNote && (
                            <FileText
                              className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400"
                              aria-label="Has personal note"
                            />
                          )}
                        </div>
                        <p
                          className={`mt-0.5 line-clamp-1 text-xs leading-relaxed ${
                            checked
                              ? 'text-slate-400 dark:text-slate-600'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {video.summary}
                        </p>
                        {/* Compact mobile-only metadata line */}
                        <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-400 md:hidden dark:text-slate-500">
                          <span>{video.destination}</span>
                          {video.author && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{video.author}</span>
                            </>
                          )}
                          {video.sentDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">{video.sentDate}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Destination */}
                  <td className="hidden px-3 py-3 align-top md:table-cell">
                    <span className="text-[13px] text-slate-700 dark:text-slate-300">
                      {video.destination}
                    </span>
                    {video.subReels.length > 0 && (
                      <div className="mt-0.5 text-[11px] text-slate-400 tabular-nums dark:text-slate-500">
                        {video.subReels.length} reels bundled
                      </div>
                    )}
                  </td>

                  {/* Category (unboxed inline metadata) */}
                  <td className="hidden px-3 py-3 align-top xl:table-cell">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {video.typeTags.length > 0
                        ? video.typeTags.slice(0, 3).map(formatTagLabel).join(' · ')
                        : '—'}
                    </span>
                  </td>

                  {/* Author */}
                  <td className="hidden px-3 py-3 align-top lg:table-cell">
                    <span className="block max-w-[160px] truncate text-xs text-slate-600 dark:text-slate-400">
                      {video.author ?? '—'}
                    </span>
                  </td>

                  {/* Sent Date */}
                  <td className="hidden px-3 py-3 text-right align-top font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap sm:table-cell dark:text-slate-400">
                    {video.sentDate ?? '—'}
                  </td>

                  {/* Actions: Star + External link */}
                  <td
                    className="py-2 pl-1 pr-2 text-right align-middle"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center justify-end gap-0.5">
                      <button
                        type="button"
                        onClick={() => onToggleStarred(video.id)}
                        aria-label={starred ? `Remove star from ${video.title}` : `Star ${video.title}`}
                        title={starred ? 'Starred' : 'Star video'}
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                          starred
                            ? 'text-amber-500 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-500/10'
                            : 'text-slate-400 opacity-70 hover:bg-slate-100 hover:text-slate-700 hover:opacity-100 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        <Star className={`h-4 w-4 ${starred ? 'fill-current' : ''}`} />
                      </button>
                      {video.primaryUrl && (
                        <a
                          href={video.primaryUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${video.title} on Instagram`}
                          title="Open on Instagram"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-blue-400"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
