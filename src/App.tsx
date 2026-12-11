import { useCallback, useEffect, useMemo, useState } from 'react';
import { ALBUMS_DATA } from './data/albums';
import { Album, GenreGroup, Review, SortOrder } from './types/album';
import { Header } from './components/Header';
import { LobbyView } from './components/LobbyView';
import { StudioView } from './components/StudioView';
import { CreditsView } from './components/CreditsView';
import { useVinylAudio } from './hooks/useVinylAudio';
import { isStaticHost } from './utils/lyricsClient';

const LOCAL_REVIEWS_KEY = 'spinlog_reviews_v1';

function readLocalReviews(): Record<string, Review[]> {
  try {
    const raw = window.localStorage.getItem(LOCAL_REVIEWS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, Review[]>)
      : {};
  } catch {
    return {};
  }
}

function writeLocalReviews(map: Record<string, Review[]>) {
  try {
    window.localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export default function App() {
  const [mode, setMode] = useState<'lobby' | 'studio' | 'credits'>('lobby');
  const [genreFilter, setGenreFilter] = useState<GenreGroup>('ALL');
  const [artistFilter, setArtistFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('CURATED');

  // Studio playback state
  const [selectedAlbumId, setSelectedAlbumId] = useState<string>(ALBUMS_DATA[0].album_id);
  const [currentSide, setCurrentSide] = useState<'A' | 'B'>('A');
  const [currentTrackIndex, setCurrentTrackIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);

  // Persisted reviews map (hydrated from localStorage and synced with /api/reviews when available)
  const [serverReviewsMap, setServerReviewsMap] = useState<Record<string, Review[]>>(() =>
    typeof window !== 'undefined' ? readLocalReviews() : {}
  );

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Fetch persisted community reviews from Express server if running full-stack
  useEffect(() => {
    if (isStaticHost()) return;
    let active = true;
    async function loadReviews() {
      try {
        const res = await fetch('/api/reviews');
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) return;
        const data = (await res.json()) as Record<string, Review[]>;
        if (active && data && typeof data === 'object') {
          setServerReviewsMap(data);
          writeLocalReviews(data);
        }
      } catch {
        // Static hosting fallback uses localStorage
      }
    }
    void loadReviews();
    return () => {
      active = false;
    };
  }, []);

  // Compute merged albums with dynamic average ratings from persisted reviews
  const albumsWithReviews = useMemo(() => {
    return ALBUMS_DATA.map((album) => {
      const persisted = serverReviewsMap[album.album_id] ?? [];
      const combined = [...persisted, ...album.reviews];
      const avg =
        combined.length > 0
          ? Number((combined.reduce((acc, r) => acc + r.rating, 0) / combined.length).toFixed(1))
          : album.rating;
      return {
        ...album,
        rating: avg,
        reviews: combined,
      };
    });
  }, [serverReviewsMap]);

  const filteredAlbums = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = albumsWithReviews.filter((album) => {
      const matchGenre = genreFilter === 'ALL' || album.genre_group === genreFilter;
      const matchArtist = artistFilter === 'ALL' || album.artist_key === artistFilter;
      const matchQuery =
        !q ||
        album.title.toLowerCase().includes(q) ||
        album.artist.toLowerCase().includes(q) ||
        album.artist_en.toLowerCase().includes(q) ||
        album.genre.some((g) => g.toLowerCase().includes(q)) ||
        album.tracks.some((t) => t.title.toLowerCase().includes(q));

      return matchGenre && matchArtist && matchQuery;
    });

    if (sortOrder === 'NEWEST') {
      return [...list].sort((a, b) => b.release_year - a.release_year);
    }
    if (sortOrder === 'OLDEST') {
      return [...list].sort((a, b) => a.release_year - b.release_year);
    }
    if (sortOrder === 'RATING') {
      return [...list].sort((a, b) => b.rating - a.rating);
    }
    if (sortOrder === 'TITLE') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title, 'ko'));
    }
    return list;
  }, [albumsWithReviews, artistFilter, genreFilter, searchQuery, sortOrder]);

  const selectedAlbum = useMemo(
    () =>
      albumsWithReviews.find((a) => a.album_id === selectedAlbumId) ?? albumsWithReviews[0],
    [albumsWithReviews, selectedAlbumId]
  );

  const { isAudioOn, toggleAudio } = useVinylAudio(selectedAlbum.chords);

  const handleOpenAlbum = useCallback((album: Album) => {
    setSelectedAlbumId(album.album_id);
    setCurrentSide('A');
    setCurrentTrackIndex(0);
    setIsPlaying(true);
    setMode('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleRandomPick = useCallback(() => {
    const pool = filteredAlbums.length > 0 ? filteredAlbums : albumsWithReviews;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    if (picked) {
      handleOpenAlbum(picked);
      showToast(`${picked.artist} — ${picked.title} 음반을 꺼냈습니다.`);
    }
  }, [albumsWithReviews, filteredAlbums, handleOpenAlbum, showToast]);

  const handleResetFilters = useCallback(() => {
    setGenreFilter('ALL');
    setArtistFilter('ALL');
    setSearchQuery('');
    setSortOrder('CURATED');
  }, []);

  const handleSelectTrack = useCallback(
    (idx: number) => {
      const target = selectedAlbum.tracks[idx];
      if (!target) return;
      setCurrentTrackIndex(idx);
      setCurrentSide(target.side);
      setIsPlaying(true);
    },
    [selectedAlbum.tracks]
  );

  const handleSwitchSide = useCallback(
    (side: 'A' | 'B') => {
      setCurrentSide(side);
      const firstOnSide = selectedAlbum.tracks.findIndex((t) => t.side === side);
      if (firstOnSide !== -1) {
        setCurrentTrackIndex(firstOnSide);
        setIsPlaying(true);
      }
      showToast(`바이닐을 뒤집어 SIDE ${side}를 재생합니다.`);
    },
    [selectedAlbum.tracks, showToast]
  );

  const handlePrevTrack = useCallback(() => {
    const total = selectedAlbum.tracks.length;
    const nextIdx = (currentTrackIndex - 1 + total) % total;
    handleSelectTrack(nextIdx);
  }, [currentTrackIndex, handleSelectTrack, selectedAlbum.tracks.length]);

  const handleNextTrack = useCallback(() => {
    const total = selectedAlbum.tracks.length;
    const nextIdx = (currentTrackIndex + 1) % total;
    handleSelectTrack(nextIdx);
  }, [currentTrackIndex, handleSelectTrack, selectedAlbum.tracks.length]);

  const handleToggleAudio = useCallback(() => {
    const turnedOn = toggleAudio();
    if (turnedOn) {
      showToast('아날로그 바이닐 사운드가 켜졌습니다.');
    }
  }, [showToast, toggleAudio]);

  const handleSubmitReview = useCallback(
    async (
      albumId: string,
      payload: { user: string; rating: number; tags: string[]; comment: string }
    ) => {
      if (!isStaticHost()) {
        try {
          const res = await fetch(`/api/reviews/${encodeURIComponent(albumId)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          const contentType = res.headers.get('content-type') || '';
          if (res.ok && contentType.includes('application/json')) {
            const saved = (await res.json()) as Review;
            setServerReviewsMap((prev) => {
              const next = {
                ...prev,
                [albumId]: [saved, ...(prev[albumId] ?? [])],
              };
              writeLocalReviews(next);
              return next;
            });
            showToast('평점과 감상평이 아카이브에 등록되었습니다.');
            return;
          }
        } catch {
          // Fall through to localStorage persistence
        }
      }

      const localReview: Review = {
        id: `local-${Date.now()}`,
        user: payload.user,
        rating: payload.rating,
        tags: payload.tags,
        comment: payload.comment,
        date: '방금 전',
      };
      setServerReviewsMap((prev) => {
        const next = {
          ...prev,
          [albumId]: [localReview, ...(prev[albumId] ?? [])],
        };
        writeLocalReviews(next);
        return next;
      });
      showToast('평점과 감상평이 등록되었습니다.');
    },
    [showToast]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0B0E] text-[#F4F4F6]">
      <div className="noise-overlay" aria-hidden="true" />

      <Header
        mode={mode}
        activeGenre={genreFilter}
        onSelectGenre={(genre) => setGenreFilter(genre)}
        onGoHome={() => {
          setMode('lobby');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenCredits={() => {
          setMode('credits');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onRandomPick={handleRandomPick}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
        {mode === 'lobby' && (
          <LobbyView
            allAlbums={albumsWithReviews}
            filteredAlbums={filteredAlbums}
            genreFilter={genreFilter}
            artistFilter={artistFilter}
            searchQuery={searchQuery}
            sortOrder={sortOrder}
            onGenreChange={setGenreFilter}
            onArtistChange={setArtistFilter}
            onSearchChange={setSearchQuery}
            onSortChange={setSortOrder}
            onResetFilters={handleResetFilters}
            onOpenAlbum={handleOpenAlbum}
          />
        )}

        {mode === 'studio' && (
          <StudioView
            album={selectedAlbum}
            reviews={selectedAlbum.reviews}
            currentSide={currentSide}
            currentTrackIndex={currentTrackIndex}
            isPlaying={isPlaying}
            isAudioOn={isAudioOn}
            onSwitchSide={handleSwitchSide}
            onSelectTrack={handleSelectTrack}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onPrevTrack={handlePrevTrack}
            onNextTrack={handleNextTrack}
            onToggleAudio={handleToggleAudio}
            onSubmitReview={handleSubmitReview}
          />
        )}

        {mode === 'credits' && (
          <CreditsView
            totalAlbums={albumsWithReviews.length}
            onBackToCrate={() => {
              setMode('lobby');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
      </main>

      <footer className="w-full border-t border-white/[0.06] bg-[#0B0B0E]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#9CA3AF]">
          <span className="font-mono tracking-wide">
            SPIN:LOG · Digital Vinyl Archive ({albumsWithReviews.length} LPs)
          </span>
          <button
            type="button"
            onClick={() => {
              setMode('credits');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-[#9CA3AF] hover:text-[#E5A93C] underline underline-offset-4 decoration-white/20 transition-colors cursor-pointer whitespace-nowrap"
          >
            Credits · 내가 한 일 · AI가 한 일 · 출처 · AI 이미지 고지
          </button>
        </div>
      </footer>

      {/* Subtle Toast Banner */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-[#1B1B22] border border-[#E5A93C]/45 text-[#F4F4F6] px-4 py-3 rounded-xl shadow-2xl text-xs sm:text-sm"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
