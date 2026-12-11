import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, X, ArrowRight } from 'lucide-react';
import { Album, GenreGroup, SortOrder } from '../types/album';
import { AlbumCoverArt } from './AlbumCoverArt';

interface LobbyViewProps {
  allAlbums: Album[];
  filteredAlbums: Album[];
  genreFilter: GenreGroup;
  artistFilter: string;
  searchQuery: string;
  sortOrder: SortOrder;
  onGenreChange: (genre: GenreGroup) => void;
  onArtistChange: (artist: string) => void;
  onSearchChange: (q: string) => void;
  onSortChange: (order: SortOrder) => void;
  onResetFilters: () => void;
  onOpenAlbum: (album: Album) => void;
}

const GENRE_TABS: { id: GenreGroup; label: string }[] = [
  { id: 'ALL', label: '전체 명반' },
  { id: 'HIPHOP', label: '힙합 · 재즈힙합' },
  { id: 'INDIE', label: '인디 록 · 포크' },
  { id: 'KPOP', label: 'K-POP' },
];

export function LobbyView({
  allAlbums,
  filteredAlbums,
  genreFilter,
  artistFilter,
  searchQuery,
  sortOrder,
  onGenreChange,
  onArtistChange,
  onSearchChange,
  onSortChange,
  onResetFilters,
  onOpenAlbum,
}: LobbyViewProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );
  const wheelThrottleRef = useRef(false);
  const touchStartXRef = useRef(0);

  // Clamp activeIndex when filtered list shrinks
  useEffect(() => {
    setActiveIndex(0);
  }, [genreFilter, artistFilter, searchQuery, sortOrder]);

  useEffect(() => {
    const handleResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const artistCounts = useMemo(() => {
    const map = new Map<string, number>();
    allAlbums.forEach((a) => {
      map.set(a.artist_key, (map.get(a.artist_key) ?? 0) + 1);
    });
    return Array.from(map.entries());
  }, [allAlbums]);

  const total = filteredAlbums.length;
  const safeIndex = total > 0 ? activeIndex % total : 0;
  const activeAlbum = filteredAlbums[safeIndex] ?? null;

  const prevAlbum = useCallback(() => {
    if (total === 0) return;
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  const nextAlbum = useCallback(() => {
    if (total === 0) return;
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName ?? '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') nextAlbum();
      if (e.key === 'ArrowLeft') prevAlbum();
      if (e.key === 'Enter' && activeAlbum) {
        onOpenAlbum(activeAlbum);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeAlbum, nextAlbum, onOpenAlbum, prevAlbum]);

  const handleWheel = (e: React.WheelEvent) => {
    if (total <= 1) return;
    if (wheelThrottleRef.current) return;
    wheelThrottleRef.current = true;
    if (e.deltaY > 0 || e.deltaX > 0) nextAlbum();
    else prevAlbum();
    window.setTimeout(() => {
      wheelThrottleRef.current = false;
    }, 260);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.changedTouches[0].screenX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const diff = e.changedTouches[0].screenX - touchStartXRef.current;
    if (Math.abs(diff) > 38) {
      if (diff < 0) nextAlbum();
      else prevAlbum();
    }
  };

  const spacing = viewportWidth < 640 ? 135 : viewportWidth < 1024 ? 195 : 235;

  return (
    <section className="flex flex-col justify-between min-h-[calc(100vh-6.5rem)] gap-4">
      {/* Workspace Filter & Search Toolbar */}
      <div className="w-full bg-[#131318] border border-white/[0.08] rounded-2xl p-4 flex flex-col gap-3">
        {/* Top Row: Search, Genre Tabs, Sort, Unboxed Count */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Segmented Genre Controls */}
          <div
            role="tablist"
            aria-label="장르 필터"
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
          >
            {GENRE_TABS.map((tab) => {
              const isActive = genreFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onGenreChange(tab.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93C] ${
                    isActive
                      ? 'bg-[#E5A93C] text-[#0B0B0E] font-semibold'
                      : 'bg-[#1B1B22] text-[#9CA3AF] hover:text-[#F4F4F6]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search & Sort Controls */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 flex-1 lg:max-w-lg lg:justify-end">
            <div className="relative flex-1 min-w-0 w-full sm:w-auto sm:min-w-[200px]">
              <Search
                className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="앨범명, 아티스트, 수록곡 제목 검색..."
                aria-label="앨범, 아티스트, 수록곡 통합 검색"
                className="w-full pl-9 pr-8 py-2 rounded-lg bg-[#0B0B0E] border border-white/10 text-xs sm:text-sm text-[#F4F4F6] placeholder-[#9CA3AF]/60 focus:outline-none focus:border-[#E5A93C] transition-colors"
              />
              {searchQuery.length > 0 && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="검색어 지우기"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#F4F4F6] p-0.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              value={sortOrder}
              onChange={(e) => onSortChange(e.target.value as SortOrder)}
              aria-label="정렬 순서"
              className="px-3 py-2 rounded-lg bg-[#0B0B0E] border border-white/10 text-xs sm:text-sm text-[#9CA3AF] focus:outline-none focus:border-[#E5A93C] cursor-pointer shrink-0"
            >
              <option value="CURATED">큐레이션순</option>
              <option value="NEWEST">최신 발매순</option>
              <option value="OLDEST">오래된 명반순</option>
              <option value="RATING">평점 높은순</option>
              <option value="TITLE">앨범 가나다순</option>
            </select>

            <span className="text-xs font-mono tabular-nums text-[#9CA3AF] whitespace-nowrap shrink-0 pl-1">
              {filteredAlbums.length} / {allAlbums.length} LPs
            </span>
          </div>
        </div>

        {/* Second Row: Artist Quick-Filter Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2.5 border-t border-white/[0.06]">
          <button
            type="button"
            onClick={() => onArtistChange('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              artistFilter === 'ALL'
                ? 'bg-[rgba(229,169,60,0.14)] text-[#E5A93C] font-semibold'
                : 'text-[#9CA3AF] hover:text-[#F4F4F6] hover:bg-white/[0.04]'
            }`}
          >
            전체 아티스트
          </button>
          {artistCounts.map(([artist, count]) => {
            const isActive = artistFilter === artist;
            return (
              <button
                key={artist}
                type="button"
                onClick={() => onArtistChange(artist)}
                className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[rgba(229,169,60,0.14)] text-[#E5A93C] font-semibold'
                    : 'text-[#9CA3AF] hover:text-[#F4F4F6] hover:bg-white/[0.04]'
                }`}
              >
                {artist}
                {count > 1 ? ` (${count})` : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 3D Carousel Stage or Empty State */}
      {total === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-16 text-center">
          <p className="text-lg font-medium text-[#F4F4F6] mb-1.5">
            조건에 맞는 LP 음반을 찾지 못했습니다.
          </p>
          <p className="text-sm text-[#9CA3AF] mb-5">
            검색어나 아티스트·장르 필터를 초기화하면 {allAlbums.length}장의 아카이브를 다시 볼 수 있습니다.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="px-5 py-2.5 rounded-lg bg-[#E5A93C] hover:bg-[#ebb754] text-[#0B0B0E] text-sm font-semibold transition-colors cursor-pointer"
          >
            전체 {allAlbums.length}장 다시 보기
          </button>
        </div>
      ) : (
        <>
          {/* 3D LP Crate Carousel */}
          <div
            onWheel={handleWheel}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="carousel-stage relative w-full h-[290px] sm:h-[365px] flex items-center justify-center overflow-x-clip overflow-y-visible"
            aria-label="3D LP 음반 크레이트"
          >
            {filteredAlbums.map((album, idx) => {
              let offset = idx - safeIndex;
              if (total > 2) {
                if (offset > Math.floor(total / 2)) offset -= total;
                if (offset < -Math.floor(total / 2)) offset += total;
              }

              const absOffset = Math.abs(offset);
              const isCenter = offset === 0;
              const translateX = offset * spacing;
              const translateZ = isCenter ? 65 : -absOffset * 120;
              const rotateY = offset * -20;
              const scale = isCenter ? 1 : Math.max(0.68, 1 - absOffset * 0.15);
              const opacity = absOffset > 2 ? 0 : Math.max(0.32, 1 - absOffset * 0.28);
              const zIndex = 30 - absOffset * 5;

              return (
                <div
                  key={album.album_id}
                  onClick={() => {
                    if (isCenter) onOpenAlbum(album);
                    else setActiveIndex(idx);
                  }}
                  role="button"
                  tabIndex={isCenter ? 0 : -1}
                  aria-label={`${album.artist} - ${album.title} (${album.release_year})`}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && isCenter) {
                      e.preventDefault();
                      onOpenAlbum(album);
                    }
                  }}
                  className={`lp-crate-item ${isCenter ? 'is-center' : ''}`}
                  style={{
                    transform: `translateX(${translateX}px) translateZ(${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                    opacity,
                    zIndex,
                    filter: isCenter ? 'none' : 'brightness(0.62)',
                  }}
                >
                  <div className="relative w-[205px] h-[205px] sm:w-[250px] sm:h-[250px] flex items-center">
                    {/* Vinyl Disc Peeking Out */}
                    <div
                      className="lp-vinyl-peek absolute right-0 w-[90%] h-[90%] vinyl-disc flex items-center justify-center"
                      style={{ background: album.vinyl_color_css }}
                    >
                      <div className="vinyl-grooves" />
                      <div className="vinyl-sheen" />
                      <div
                        className="w-[34%] h-[34%] rounded-full flex items-center justify-center border-2 border-black/30 relative z-10"
                        style={{ background: album.label_bg }}
                      >
                        <div className="w-2.5 h-2.5 rounded-full bg-[#0B0B0E]" />
                      </div>
                    </div>

                    {/* Square Album Sleeve */}
                    <div className="lp-sleeve relative z-10 w-[85%] h-[85%] rounded-xl overflow-hidden border border-white/15">
                      <AlbumCoverArt album={album} size="carousel" />
                      {isCenter && (
                        <div className="absolute inset-0 bg-black/0 hover:bg-black/35 transition-colors flex items-end justify-center pb-3 opacity-0 hover:opacity-100">
                          <span className="px-3 py-1 rounded-md bg-[#0B0B0E]/90 border border-[#E5A93C]/50 text-[#E5A93C] text-xs font-medium shadow-lg">
                            턴테이블로 꺼내기
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Active Album Summary & Navigation */}
          {activeAlbum && (
            <div className="w-full max-w-3xl mx-auto flex flex-col items-center gap-3 pb-2">
              <div className="w-full bg-[#131318] border border-white/[0.08] rounded-2xl p-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-center sm:text-left min-w-0 w-full sm:flex-1">
                  {/* Clean Unboxed Metadata */}
                  <div className="flex items-center justify-center sm:justify-start gap-2 text-xs text-[#9CA3AF] mb-1">
                    <span className="font-mono tabular-nums text-[#E5A93C] font-semibold">
                      {activeAlbum.release_year}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{activeAlbum.genre.join(' / ')}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-[#F4F4F6] shrink-0">
                      ★ {activeAlbum.rating.toFixed(1)}
                    </span>
                  </div>

                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#F4F4F6] tracking-tight truncate">
                    {activeAlbum.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#9CA3AF] mt-0.5 truncate">
                    {activeAlbum.artist} ({activeAlbum.artist_en}) · 수록곡{' '}
                    <span className="tabular-nums">{activeAlbum.tracks.length}</span>트랙 ·{' '}
                    {activeAlbum.vinyl_color_name}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenAlbum(activeAlbum)}
                  className="w-full sm:w-auto justify-center px-5 py-2.5 rounded-lg bg-[#E5A93C] hover:bg-[#ebb754] text-[#0B0B0E] font-semibold text-sm transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F4F6]"
                >
                  <span>앨범 꺼내보기</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* Carousel Slide Controls */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={prevAlbum}
                  aria-label="이전 LP"
                  className="w-10 h-10 rounded-lg bg-[#131318] hover:bg-[#1B1B22] border border-white/10 flex items-center justify-center text-[#F4F4F6] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93C]"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-1.5 max-w-[240px] sm:max-w-none overflow-x-auto no-scrollbar py-1">
                  {filteredAlbums.map((album, idx) => {
                    const isCurrent = idx === safeIndex;
                    return (
                      <button
                        key={album.album_id}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        aria-label={`${album.title} 선택`}
                        className={`h-1.5 rounded-full transition-all shrink-0 cursor-pointer ${
                          isCurrent ? 'w-6 bg-[#E5A93C]' : 'w-1.5 bg-white/25 hover:bg-white/50'
                        }`}
                      />
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={nextAlbum}
                  aria-label="다음 LP"
                  className="w-10 h-10 rounded-lg bg-[#131318] hover:bg-[#1B1B22] border border-white/10 flex items-center justify-center text-[#F4F4F6] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93C]"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
