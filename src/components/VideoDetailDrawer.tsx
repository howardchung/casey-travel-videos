import { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Star,
  X,
} from 'lucide-react';
import type { TravelVideo } from '../types';
import { formatTagLabel } from '../utils/dataset';

interface VideoDetailDrawerProps {
  video: TravelVideo | null;
  checkedAt: string | undefined;
  starred: boolean;
  note: string;
  currentIndex: number;
  totalInList: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleChecked: (id: string) => void;
  onToggleStarred: (id: string) => void;
  onChangeNote: (id: string, text: string) => void;
}

type DetailTab = 'onScreen' | 'transcript' | 'caption' | 'reels';

export function VideoDetailDrawer({
  video,
  checkedAt,
  starred,
  note,
  currentIndex,
  totalInList,
  onClose,
  onPrev,
  onNext,
  onToggleChecked,
  onToggleStarred,
  onChangeNote,
}: VideoDetailDrawerProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>('onScreen');

  // Reset default content tab when switching videos
  useEffect(() => {
    if (!video) return;
    if (video.subReels.length > 0) {
      setActiveTab('reels');
    } else if (video.onScreenText.length > 0) {
      setActiveTab('onScreen');
    } else if (video.transcript) {
      setActiveTab('transcript');
    } else if (video.caption) {
      setActiveTab('caption');
    }
  }, [video]);

  // Keyboard shortcuts: Escape closes, Left/Right steps through items
  useEffect(() => {
    if (!video) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === 'TEXTAREA' ||
          target.tagName === 'INPUT' ||
          target.isContentEditable);

      if (event.key === 'Escape') {
        onClose();
      } else if (!isEditing && event.key === 'ArrowLeft' && currentIndex > 0) {
        event.preventDefault();
        onPrev();
      } else if (
        !isEditing &&
        event.key === 'ArrowRight' &&
        currentIndex < totalInList - 1
      ) {
        event.preventDefault();
        onNext();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [video, currentIndex, totalInList, onClose, onPrev, onNext]);

  if (!video) return null;

  const isChecked = Boolean(checkedAt);

  const availableTabs: Array<{ key: DetailTab; label: string }> = [];
  if (video.subReels.length > 0) {
    availableTabs.push({ key: 'reels', label: `Included Reels (${video.subReels.length})` });
  }
  if (video.onScreenText.length > 0) {
    availableTabs.push({ key: 'onScreen', label: `On-Screen Text (${video.onScreenText.length})` });
  }
  if (video.transcript) {
    availableTabs.push({ key: 'transcript', label: 'Transcript' });
  }
  if (video.caption) {
    availableTabs.push({ key: 'caption', label: 'Caption' });
  }

  const effectiveTab = availableTabs.some((t) => t.key === activeTab)
    ? activeTab
    : availableTabs[0]?.key;

  const formattedCheckedDate = checkedAt
    ? new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }).format(new Date(checkedAt))
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-video-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/35 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <div className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#111827]">
        {/* Top bar */}
        <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-5 dark:border-slate-800">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onPrev}
              disabled={currentIndex <= 0}
              aria-label="Previous video"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onNext}
              disabled={currentIndex >= totalInList - 1}
              aria-label="Next video"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <span className="ml-1.5 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {currentIndex + 1} / {totalInList}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleStarred(video.id)}
              aria-label={starred ? 'Remove star' : 'Star video'}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                starred
                  ? 'border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-400'
                  : 'border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              <Star className={`h-4 w-4 ${starred ? 'fill-current' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => onToggleChecked(video.id)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                isChecked
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400'
                  : 'border border-slate-300 bg-white text-slate-900 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
              <span>{isChecked ? 'Checked' : 'Check Off'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close details"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {/* Header block */}
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              {video.number !== null && (
                <>
                  <span className="font-mono tabular-nums">#{video.number}</span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {video.destination}
              </span>
              {video.author && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{video.author}</span>
                </>
              )}
              {video.sentDate && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">Sent {video.sentDate}</span>
                </>
              )}
            </div>

            <h2
              id="drawer-video-title"
              className="mt-2 font-display text-xl font-semibold leading-snug text-slate-950 dark:text-white"
            >
              {video.title}
            </h2>

            {formattedCheckedDate && (
              <p className="mt-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                Checked off on {formattedCheckedDate}
              </p>
            )}

            {/* Tags as clean unboxed inline text */}
            {video.allTags.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                {video.typeTags.length > 0 && (
                  <span>
                    {video.typeTags.map(formatTagLabel).join(' · ')}
                  </span>
                )}
                {video.typeTags.length > 0 && video.locationTags.length > 0 && (
                  <span aria-hidden="true">/</span>
                )}
                {video.locationTags.length > 0 && (
                  <span className="text-slate-400 dark:text-slate-500">
                    {video.locationTags.join(' · ')}
                  </span>
                )}
              </div>
            )}

            {video.primaryUrl && (
              <div className="mt-4">
                <a
                  href={video.primaryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
                >
                  <span>Open Reel on Instagram</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            )}
          </div>

          {/* Summary & Narrative */}
          <div className="border-t border-slate-200 pt-5 space-y-4 dark:border-slate-800">
            <div>
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Summary
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                {video.summary}
              </p>
            </div>

            {video.narrativeSummary && (
              <div>
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  What Happens in the Video
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {video.narrativeSummary}
                </p>
              </div>
            )}
          </div>

          {/* Key Points */}
          {video.keyPoints.length > 0 && (
            <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Key Points
              </h3>
              <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {video.keyPoints.map((point, index) => (
                  <li key={index} className="flex gap-2.5">
                    <span className="mt-0.5 font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500">
                      {String(index + 1).padStart(2, '0')}.
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Personal Note */}
          <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <label
                htmlFor="video-personal-note"
                className="text-xs font-semibold text-slate-500 dark:text-slate-400"
              >
                Personal Notes
              </label>
              {note.trim().length > 0 && (
                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                  Saved locally
                </span>
              )}
            </div>
            <textarea
              id="video-personal-note"
              value={note}
              onChange={(e) => onChangeNote(video.id, e.target.value)}
              rows={3}
              placeholder="Add itinerary ideas, restaurants to book, or trip reminders..."
              className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-400 dark:focus:bg-slate-900"
            />
          </div>

          {/* Rich Media Content Tabs (On-Screen Text / Transcript / Caption / Sub-Reels) */}
          {availableTabs.length > 0 && (
            <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
              <div
                className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80"
                role="tablist"
              >
                {availableTabs.map((tab) => {
                  const isActive = effectiveTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveTab(tab.key)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                        isActive
                          ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-700 dark:text-white'
                          : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4">
                {effectiveTab === 'onScreen' && (
                  <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-slate-50/50 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/40">
                    {video.onScreenText.map((line, index) => (
                      <li
                        key={index}
                        className="px-4 py-2.5 text-[13px] leading-relaxed text-slate-700 whitespace-pre-line dark:text-slate-300"
                      >
                        {line}
                      </li>
                    ))}
                  </ul>
                )}

                {effectiveTab === 'transcript' && video.transcript && (
                  <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-4 text-[13px] leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-300">
                    {video.transcript.split('\n').filter(Boolean).map((line, index) => {
                      const speakerMatch = line.match(/^(S\d+):\s*(.*)$/);
                      if (speakerMatch) {
                        return (
                          <p key={index} className="flex gap-2.5">
                            <span className="shrink-0 font-mono text-xs font-medium text-slate-400 dark:text-slate-500">
                              {speakerMatch[1]}
                            </span>
                            <span>{speakerMatch[2]}</span>
                          </p>
                        );
                      }
                      return <p key={index}>{line}</p>;
                    })}
                    {video.transcriptTruncated && (
                      <p className="pt-1 text-xs italic text-slate-400 dark:text-slate-500">
                        Transcript truncated in source data.
                      </p>
                    )}
                  </div>
                )}

                {effectiveTab === 'caption' && video.caption && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4 text-[13px] leading-relaxed text-slate-700 whitespace-pre-line break-words dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-300">
                    {video.caption}
                  </div>
                )}

                {effectiveTab === 'reels' && video.subReels.length > 0 && (
                  <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                    {video.subReels.map((reel, idx) => (
                      <div key={reel.shortcode} className="p-4 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                            Reel {idx + 1} · {reel.shortcode}
                          </span>
                          <a
                            href={reel.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline dark:text-blue-400"
                          >
                            <span>Open Reel</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                        {reel.narrativeSummary && (
                          <p className="text-[13px] leading-relaxed text-slate-700 dark:text-slate-300">
                            {reel.narrativeSummary}
                          </p>
                        )}
                        {reel.keyPoints.length > 0 && (
                          <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                            {reel.keyPoints.map((kp, i) => (
                              <li key={i}>• {kp}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
