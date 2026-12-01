import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const DATA_DIR = path.resolve(__dirname, 'data');
const REVIEWS_FILE = path.resolve(DATA_DIR, 'reviews.json');

// Ensure confined reviews file path
if (!REVIEWS_FILE.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid reviews storage path configuration.');
}

interface StoredReview {
  id: string;
  user: string;
  rating: number;
  tags: string[];
  comment: string;
  date: string;
}

type ReviewsStore = Record<string, StoredReview[]>;

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readStoredReviews(): ReviewsStore {
  try {
    ensureDataDir();
    if (!fs.existsSync(REVIEWS_FILE)) {
      return {};
    }
    const raw = fs.readFileSync(REVIEWS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as ReviewsStore;
    }
    return {};
  } catch {
    return {};
  }
}

function writeStoredReviews(store: ReviewsStore) {
  ensureDataDir();
  fs.writeFileSync(REVIEWS_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

interface LyricsResult {
  found: boolean;
  lyrics: string | null;
  syncedLyrics: string | null;
  source: string;
  matchedTrack?: string;
  matchedArtist?: string;
}

// In-memory LRU-like cache for lyrics lookups
const lyricsCache = new Map<string, LyricsResult>();

function cleanTrackTitle(raw: string): string {
  return raw
    .replace(/\s*\((?:feat\.?|featuring|narr\.?|bonus track|intro|prod\.?|\d{4}|'\d{2} korean ver\.?)\s*[^)]*\)/gi, '')
    .replace(/\s*\(feat\..*$/gi, '')
    .trim();
}

async function fetchFromLrcLib(
  title: string,
  artist: string,
  artistEn?: string
): Promise<LyricsResult | null> {
  const candidates = [artist, artistEn].filter((v): v is string => Boolean(v && v.trim()));
  const cleanedTitle = cleanTrackTitle(title);

  for (const artistCandidate of candidates) {
    const queryUrl = new URL('https://lrclib.net/api/search');
    queryUrl.searchParams.set('track_name', cleanedTitle);
    queryUrl.searchParams.set('artist_name', artistCandidate);

    try {
      const response = await fetch(queryUrl.toString(), {
        headers: {
          'User-Agent': 'SPINLOG-Digital-Record-Shop/2.0',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(4500),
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
    } catch {
      // Try next candidate
    }
  }

  // Secondary fallback: title-only search on LRCLIB with artist substring check
  try {
    const fallbackUrl = new URL('https://lrclib.net/api/search');
    fallbackUrl.searchParams.set('q', `${cleanedTitle} ${artist}`);
    const response = await fetch(fallbackUrl.toString(), {
      headers: {
        'User-Agent': 'SPINLOG-Digital-Record-Shop/2.0',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(4500),
    });

    if (response.ok) {
      const results = (await response.json()) as Array<{
        trackName?: string;
        artistName?: string;
        plainLyrics?: string | null;
        syncedLyrics?: string | null;
      }>;
      if (Array.isArray(results) && results.length > 0) {
        const lowerArtists = [artist, artistEn].filter(Boolean).map((s) => s!.toLowerCase());
        const matched = results.find((r) => {
          const rArtist = (r.artistName || '').toLowerCase();
          return (r.plainLyrics || r.syncedLyrics) && lowerArtists.some((a) => rArtist.includes(a) || a.includes(rArtist));
        });
        if (matched) {
          return {
            found: true,
            lyrics: matched.plainLyrics ?? null,
            syncedLyrics: matched.syncedLyrics ?? null,
            source: 'LRCLIB',
            matchedTrack: matched.trackName,
            matchedArtist: matched.artistName,
          };
        }
      }
    }
  } catch {
    // Fall through
  }

  return null;
}

async function fetchFromMusixmatch(
  title: string,
  artist: string,
  artistEn?: string
): Promise<LyricsResult | null> {
  const apiKey = process.env.MUSIXMATCH_API_KEY;
  if (!apiKey) return null;

  const cleanedTitle = cleanTrackTitle(title);
  const artistQuery = artistEn || artist;

  try {
    const url = new URL('https://api.musixmatch.com/ws/1.1/matcher.lyrics.get');
    url.searchParams.set('apikey', apiKey);
    url.searchParams.set('q_track', cleanedTitle);
    url.searchParams.set('q_artist', artistQuery);

    const response = await fetch(url.toString(), {
      signal: AbortSignal.timeout(4500),
    });
    if (!response.ok) return null;

    const json = (await response.json()) as {
      message?: {
        header?: { status_code?: number };
        body?: { lyrics?: { lyrics_body?: string } };
      };
    };

    const body = json?.message?.body?.lyrics?.lyrics_body;
    if (json?.message?.header?.status_code === 200 && body) {
      return {
        found: true,
        lyrics: body,
        syncedLyrics: null,
        source: 'Musixmatch',
        matchedTrack: cleanedTitle,
        matchedArtist: artistQuery,
      };
    }
  } catch {
    // Ignore errors and return null
  }
  return null;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // In-app Live Lyrics Proxy Endpoint
  app.get('/api/lyrics', async (req, res) => {
    const artist = typeof req.query.artist === 'string' ? req.query.artist.trim().slice(0, 120) : '';
    const artistEn = typeof req.query.artistEn === 'string' ? req.query.artistEn.trim().slice(0, 120) : '';
    const title = typeof req.query.title === 'string' ? req.query.title.trim().slice(0, 160) : '';

    if (!artist || !title) {
      res.status(400).json({ error: 'artist and title query parameters are required.' });
      return;
    }

    const cacheKey = `${artist.toLowerCase()}::${title.toLowerCase()}`;
    const cached = lyricsCache.get(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    // 1. Try LRCLIB (free, reliable, synced + plain lyrics)
    let result = await fetchFromLrcLib(title, artist, artistEn);

    // 2. Optionally try Musixmatch if server-side key is configured
    if (!result) {
      result = await fetchFromMusixmatch(title, artist, artistEn);
    }

    if (!result) {
      result = {
        found: false,
        lyrics: null,
        syncedLyrics: null,
        source: 'Archive Liner Note',
      };
    }

    if (lyricsCache.size > 400) {
      const firstKey = lyricsCache.keys().next().value;
      if (firstKey) lyricsCache.delete(firstKey);
    }
    lyricsCache.set(cacheKey, result);

    res.json(result);
  });

  // Persistent Community Reviews API
  app.get('/api/reviews', (_req, res) => {
    const store = readStoredReviews();
    res.json(store);
  });

  app.post('/api/reviews/:albumId', (req, res) => {
    const albumId = req.params.albumId;
    if (!/^[a-z0-9-]+$/.test(albumId) || albumId.length > 64) {
      res.status(400).json({ error: 'Invalid albumId.' });
      return;
    }

    const body = req.body as {
      user?: unknown;
      rating?: unknown;
      tags?: unknown;
      comment?: unknown;
    };

    const rawUser = typeof body.user === 'string' ? body.user.trim() : '';
    const user = (rawUser || 'vinyl_digger').slice(0, 24);
    const comment = typeof body.comment === 'string' ? body.comment.trim() : '';

    if (!comment || comment.length > 220) {
      res.status(400).json({ error: 'Comment must be between 1 and 220 characters.' });
      return;
    }

    const numericRating = typeof body.rating === 'number' ? body.rating : Number(body.rating);
    if (!Number.isFinite(numericRating) || numericRating < 1 || numericRating > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5.' });
      return;
    }

    const tags = Array.isArray(body.tags)
      ? body.tags
          .filter((t): t is string => typeof t === 'string')
          .map((t) => t.trim().replace(/^#/, '').slice(0, 20))
          .filter(Boolean)
          .slice(0, 4)
      : ['디깅리뷰'];

    const newReview: StoredReview = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      user,
      rating: Math.round(numericRating * 10) / 10,
      tags: tags.length > 0 ? tags : ['디깅리뷰'],
      comment,
      date: '방금 전',
    };

    const store = readStoredReviews();
    const existing = store[albumId] ?? [];
    store[albumId] = [newReview, ...existing].slice(0, 100);
    writeStoredReviews(store);

    res.status(201).json(newReview);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SPIN:LOG server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
