import { Check, ExternalLink, FileText, Star } from 'lucide-react';
import type { TravelVideo } from '../types';
import { formatTagLabel } from '../utils/dataset';

interface VideoCardsProps {
  videos: TravelVideo[];
  checkedMap: Record<string, string>;
  starredMap: Record<string, boolean>;
  notesMap: Record<string, string>;
  selectedVideoId: string | null;
  onToggleChecked: (id: string) => void;
  onToggleStarred: (id: string) => void;
  onSelectVideo: (video: TravelVideo) => void;
}

export function VideoCards({
  videos,
  checkedMap,
  starredMap,
  notesMap,
  selectedVideoId,
  onToggleChecked,
  onToggleStarred,
  onSelectVideo,
}: VideoCardsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {videos.map((video) => {
        const checked = Boolean(checkedMap[video.id]);
        const starred = Boolean(starredMap[video.id]);
        const hasNote = Boolean(notesMap[video.id]);
        const isSelected = selectedVideoId === video.id;

        return (
          <article
            key={video.id}
            onClick={() => onSelectVideo(video)}
            className={`group flex cursor-pointer flex-col justify-between rounded-xl border p-5 transition-colors ${
              isSelected
                ? 'border-blue-500 bg-blue-50/40 dark:border-blue-400 dark:bg-blue-500/10'
                : checked
                  ? 'border-slate-200/80 bg-slate-50/60 hover:border-slate-300 dark:border-slate-800/80 dark:bg-[#0F1522] dark:hover:border-slate-700'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#111827] dark:hover:border-slate-700'
            }`}
          >
            <div>
              {/* Quiet kicker + controls */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    aria-label={
                      checked ? `Uncheck ${video.title}` : `Check off ${video.title}`
                    }
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleChecked(video.id);
                    }}
                    className="-ml-1.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:hover:bg-slate-800"
                  >
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded border transition-colors ${
                        checked
                          ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-slate-950'
                          : 'border-slate-300 bg-white group-hover:border-slate-400 dark:border-slate-600 dark:bg-slate-900'
                      }`}
                    >
                      {checked && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                    </span>
                  </button>
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5 truncate">
                    {video.number !== null && (
                      <span className="font-mono tabular-nums text-slate-400 dark:text-slate-500">
                        #{video.number}
                      </span>
                    )}
                    <span className="truncate font-medium text-slate-600 dark:text-slate-300">
                      {video.destination}
                    </span>
                  </div>
                </div>

                <div
                  className="-mr-1.5 -mt-1 flex shrink-0 items-center gap-0.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onToggleStarred(video.id)}
                    aria-label={starred ? `Remove star from ${video.title}` : `Star ${video.title}`}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      starred
                        ? 'text-amber-500 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-500/10'
                        : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200'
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
              </div>

              {/* Title */}
              <h3
                className={`mt-2 text-[15px] font-semibold leading-snug ${
                  checked
                    ? 'text-slate-400 line-through dark:text-slate-500'
                    : 'text-slate-950 dark:text-white'
                }`}
              >
                {video.title}
              </h3>

              {/* Summary */}
              <p
                className={`mt-2 line-clamp-3 text-[13px] leading-relaxed ${
                  checked
                    ? 'text-slate-400 dark:text-slate-500'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {video.summary}
              </p>
            </div>

            {/* Clean unboxed footer metadata */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <div className="flex min-w-0 items-center gap-1.5 truncate">
                {video.typeTags.length > 0 && (
                  <span className="truncate">
                    {video.typeTags.slice(0, 2).map(formatTagLabel).join(' · ')}
                  </span>
                )}
                {video.typeTags.length > 0 && video.author && <span aria-hidden="true">·</span>}
                {video.author && <span className="truncate">{video.author}</span>}
              </div>

              <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                {hasNote && (
                  <FileText
                    className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400"
                    aria-label="Has personal note"
                  />
                )}
                {video.keyPoints.length > 0 && (
                  <span>{video.keyPoints.length} pts</span>
                )}
                {video.sentDate && <span>{video.sentDate}</span>}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
