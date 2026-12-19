export interface RawSubReelContent {
  transcript?: string;
  on_screen_text?: string[];
  caption?: string;
  narrative_summary?: string;
  key_points?: string[];
  tags?: string[];
}

export interface RawVideoEntry {
  number: number | null;
  section: string;
  title: string;
  author: string | null;
  sent_date: string | null;
  summary: string;
  url?: string;
  urls?: string[];
  shortcode?: string;
  transcript?: string;
  transcript_truncated?: boolean;
  key_points?: string[];
  on_screen_text?: string[];
  caption?: string;
  narrative_summary?: string;
  tags?: string[];
  content?: Record<string, RawSubReelContent>;
}

export interface RawDataset {
  source: string;
  updated_at: string;
  entry_count: number;
  video_count: number;
  videos: RawVideoEntry[];
}

export interface SubReelItem {
  shortcode: string;
  url: string;
  transcript?: string;
  keyPoints: string[];
  onScreenText: string[];
  caption?: string;
  narrativeSummary?: string;
  tags: string[];
}

export interface TravelVideo {
  id: string;
  docIndex: number;
  number: number | null;
  rawSection: string;
  destination: string;
  isThemeSection: boolean;
  title: string;
  author: string | null;
  sentDate: string | null;
  sentTimestamp: number | null;
  summary: string;
  primaryUrl: string | null;
  shortcode: string | null;
  transcript: string | null;
  transcriptTruncated: boolean;
  keyPoints: string[];
  onScreenText: string[];
  caption: string | null;
  narrativeSummary: string | null;
  allTags: string[];
  typeTags: string[];
  locationTags: string[];
  subReels: SubReelItem[];
  searchText: string;
}

export interface NormalizedDataset {
  source: string;
  updatedAt: string;
  entryCount: number;
  videoCount: number;
  videos: TravelVideo[];
  destinations: DestinationSummary[];
  typeTags: TagCount[];
}

export interface DestinationSummary {
  name: string;
  count: number;
  isThemeSection: boolean;
}

export interface TagCount {
  tag: string;
  count: number;
}

export type SortField =
  | 'number'
  | 'sentDate'
  | 'title'
  | 'destination'
  | 'author'
  | 'status';

export type SortDirection = 'asc' | 'desc';
export type StatusFilter = 'all' | 'unchecked' | 'checked' | 'starred';
export type ViewMode = 'table' | 'cards';

export interface ChecklistStorage {
  checked: Record<string, string>; // videoId -> ISO timestamp
  starred: Record<string, boolean>; // videoId -> true
  notes: Record<string, string>; // videoId -> personal note
}
