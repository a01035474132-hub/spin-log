import { LyricsResponse } from '../types/album';

function cleanTrackTitle(raw: string): string {
  return raw
    .replace(
      /\s*\((?:feat\.?|featuring|narr\.?|bonus track|intro|prod\.?|\d{4}|'\d{2} korean ver\.?)\s*[^)]*\)/gi,
      ''
    )
    .replace(/\s*\(feat\..*$/gi, '')
    .trim();
}

async function fetchDirectFromLrcLib(
  title: string,
  artist: string,
  artistEn: string,
  signal?: AbortSignal
): Promise<LyricsResponse> {
  const candidates = [artist, artistEn].filter((v) => v.trim().length > 0);
  const cleanedTitle = cleanTrackTitle(title);

  for (const artistCandidate of candidates) {
    const queryUrl = new URL('https://lrclib.net/api/search');
    queryUrl.searchParams.set('track_name', cleanedTitle);
    queryUrl.searchParams.set('artist_name', artistCandidate);

    try {
      const response = await fetch(queryUrl.toString(), {
        headers: { Accept: 'application/json' },
        signal,
      });
      if (!response.ok) continue;

      const results = (await response.json()) as Array<{
        trackName?: string;
        artistName?: string;
        plainLyrics?: string | null;
        syncedLyrics?: string | null;
      }>;

      if (Array.isArray(results) && results.length > 0) {
        const best = results.find((r) => r.plainLyrics || r.syncedLyrics) ?? results[0];
        if (best && (best.plainLyrics || best.syncedLyrics)) {
          return {
            found: true,
            lyrics: best.plainLyrics ?? null,
            syncedLyrics: best.syncedLyrics ?? null,
            source: 'LRCLIB',
            matchedTrack: best.trackName,
            matchedArtist: best.artistName,
          };
        }
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') throw err;
    }
  }

  return {
    found: false,
    lyrics: null,
    syncedLyrics: null,
    source: 'Archive Liner Note',
  };
}

export function isStaticHost(): boolean {
  if (import.meta.env.VITE_STATIC_HOST === 'true') {
    return true;
  }
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('.github.io')) {
    return true;
  }
  return false;
}

export async function fetchInAppLyrics(
  params: { artist: string; artistEn: string; title: string },
  signal?: AbortSignal
): Promise<LyricsResponse> {
  if (!isStaticHost()) {
    const search = new URLSearchParams({
      artist: params.artist,
      artistEn: params.artistEn,
      title: params.title,
    });

    // Try Express backend proxy first when running full-stack
    try {
      const res = await fetch(`/api/lyrics?${search.toString()}`, { signal });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        return (await res.json()) as LyricsResponse;
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') throw err;
      // Static hosting fallback
    }
  }

  return fetchDirectFromLrcLib(params.title, params.artist, params.artistEn, signal);
}
