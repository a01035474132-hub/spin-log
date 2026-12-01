export type GenreGroup = 'ALL' | 'HIPHOP' | 'INDIE' | 'KPOP';

export type SortOrder = 'CURATED' | 'NEWEST' | 'OLDEST' | 'RATING' | 'TITLE';

export type DetailTab = 'tracks' | 'story' | 'reviews';

export interface TrackCredits {
  lyrics: string;
  composed: string;
  arranged: string;
}

export interface Track {
  side: 'A' | 'B';
  no: number;
  title: string;
  duration: string;
  credits: TrackCredits;
  quote: string;
  story: string;
}

export interface Review {
  id?: string;
  user: string;
  rating: number;
  tags: string[];
  comment: string;
  date: string;
}

export interface CoverStyle {
  bg: string;
  accent: string;
  motif: 'circle-minimal' | 'editorial-frame' | 'vintage-arch' | 'geometric-grid' | 'letter-lines';
  edition: string;
}

export interface AlbumInterpretation {
  headline: string;
  body: string;
  sound_point: string;
  vinyl_point: string;
}

export interface Album {
  album_id: string;
  genre_group: Exclude<GenreGroup, 'ALL'>;
  artist_key: string;
  title: string;
  artist: string;
  artist_en: string;
  release_year: number;
  genre: string[];
  rating: number;
  main_credits: string;
  vinyl_color_css: string;
  vinyl_color_name: string;
  label_bg: string;
  label_text: string;
  cover_style: CoverStyle;
  interpretation: AlbumInterpretation;
  chords: number[];
  tracks: Track[];
  reviews: Review[];
}

export interface LyricsResponse {
  found: boolean;
  lyrics: string | null;
  syncedLyrics: string | null;
  source: string;
  matchedTrack?: string;
  matchedArtist?: string;
}
