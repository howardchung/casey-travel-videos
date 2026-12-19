import type {
  DestinationSummary,
  NormalizedDataset,
  RawDataset,
  RawVideoEntry,
  SubReelItem,
  TagCount,
  TravelVideo,
} from '../types';

export const GITHUB_REPO_URL = 'https://github.com/howardchung/casey-travel-videos';
export const GITHUB_RAW_JSON_URL =
  'https://raw.githubusercontent.com/howardchung/casey-travel-videos/main/travel-videos.json';

export const KNOWN_TYPE_TAGS = new Set([
  'food',
  'shopping',
  'collectibles',
  'sightseeing',
  'theme parks',
  'hotels',
  'flights & points',
  'transport',
  'nature',
  'nightlife',
  'arts & culture',
  'tips & hacks',
  'humor',
  'events',
  'not travel',
]);

const THEME_SECTION_PATTERNS = [
  /^flights, points/i,
  /^trip shopping:/i,
  /^travel humor$/i,
  /^everything else/i,
];

export function normalizeDestinationName(rawSection: string): string {
  return rawSection
    .replace(/\s*\(continued\)\s*$/i, '')
    .replace(/\s+continued\s*$/i, '')
    .trim();
}

export function isThemeSectionName(destination: string): boolean {
  return THEME_SECTION_PATTERNS.some((pattern) => pattern.test(destination));
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
}

function parseDateTimestamp(dateStr: string | null): number | null {
  if (!dateStr) return null;
  const parsed = Date.parse(dateStr);
  return Number.isNaN(parsed) ? null : parsed;
}

function buildSubReels(entry: RawVideoEntry): SubReelItem[] {
  if (!entry.urls || entry.urls.length === 0) return [];
  const contentMap = entry.content ?? {};
  return entry.urls.map((url) => {
    const match = url.match(/\/reel\/([^/]+)/);
    const shortcode = match ? match[1] : slugify(url);
    const details = contentMap[shortcode];
    return {
      shortcode,
      url,
      transcript: details?.transcript,
      keyPoints: details?.key_points ?? [],
      onScreenText: details?.on_screen_text ?? [],
      caption: details?.caption,
      narrativeSummary: details?.narrative_summary,
      tags: details?.tags ?? [],
    };
  });
}

export function normalizeDataset(raw: RawDataset): NormalizedDataset {
  const destinationCounts = new Map<string, number>();
  const typeTagCounts = new Map<string, number>();

  const videos: TravelVideo[] = raw.videos.map((entry, idx) => {
    const destination = normalizeDestinationName(entry.section || 'Uncategorized');
    const isThemeSection = isThemeSectionName(destination);
    const subReels = buildSubReels(entry);

    const tagSet = new Set<string>();
    (entry.tags ?? []).forEach((t) => tagSet.add(t));
    subReels.forEach((sr) => sr.tags.forEach((t) => tagSet.add(t)));

    const allTags = Array.from(tagSet);
    const typeTags = allTags.filter((t) => KNOWN_TYPE_TAGS.has(t));
    const locationTags = allTags.filter((t) => !KNOWN_TYPE_TAGS.has(t));

    destinationCounts.set(destination, (destinationCounts.get(destination) ?? 0) + 1);
    typeTags.forEach((t) => {
      typeTagCounts.set(t, (typeTagCounts.get(t) ?? 0) + 1);
    });

    const id =
      entry.shortcode ||
      (entry.number !== null ? `entry-${entry.number}` : `special-${slugify(entry.title)}`);

    const primaryUrl = entry.url || (subReels.length > 0 ? subReels[0].url : null);

    const searchParts = [
      entry.number !== null ? `#${entry.number}` : '',
      entry.title,
      destination,
      entry.section,
      entry.author ?? '',
      entry.sent_date ?? '',
      entry.summary,
      entry.narrative_summary ?? '',
      entry.caption ?? '',
      entry.transcript ?? '',
      ...(entry.key_points ?? []),
      ...(entry.on_screen_text ?? []),
      ...allTags,
      ...subReels.flatMap((sr) => [
        sr.narrativeSummary ?? '',
        sr.caption ?? '',
        ...sr.keyPoints,
        ...sr.onScreenText,
      ]),
    ];

    return {
      id,
      docIndex: idx,
      number: entry.number,
      rawSection: entry.section,
      destination,
      isThemeSection,
      title: entry.title,
      author: entry.author,
      sentDate: entry.sent_date,
      sentTimestamp: parseDateTimestamp(entry.sent_date),
      summary: entry.summary,
      primaryUrl,
      shortcode: entry.shortcode ?? null,
      transcript: entry.transcript ?? null,
      transcriptTruncated: Boolean(entry.transcript_truncated),
      keyPoints: entry.key_points ?? [],
      onScreenText: entry.on_screen_text ?? [],
      caption: entry.caption ?? null,
      narrativeSummary: entry.narrative_summary ?? null,
      allTags,
      typeTags,
      locationTags,
      subReels,
      searchText: searchParts.join(' ').toLowerCase(),
    };
  });

  const destinations: DestinationSummary[] = Array.from(destinationCounts.entries())
    .map(([name, count]) => ({
      name,
      count,
      isThemeSection: isThemeSectionName(name),
    }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.name.localeCompare(b.name);
    });

  const typeTags: TagCount[] = Array.from(typeTagCounts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.tag.localeCompare(b.tag);
    });

  return {
    source: raw.source,
    updatedAt: raw.updated_at,
    entryCount: raw.entry_count,
    videoCount: raw.video_count,
    videos,
    destinations,
    typeTags,
  };
}

export function formatTagLabel(tag: string): string {
  return tag
    .split(' ')
    .map((word) => (word === '&' ? '&' : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(' ');
}

export function formatUpdatedDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export async function fetchLatestDatasetFromGitHub(): Promise<RawDataset> {
  const response = await fetch(`${GITHUB_RAW_JSON_URL}?t=${Date.now()}`, {
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error(`GitHub returned status ${response.status}`);
  }
  const parsed = (await response.json()) as RawDataset;
  if (!parsed || !Array.isArray(parsed.videos)) {
    throw new Error('Unexpected JSON structure from repository');
  }
  return parsed;
}
