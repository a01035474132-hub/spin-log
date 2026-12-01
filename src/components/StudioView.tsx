import { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Star } from 'lucide-react';
import { Album, DetailTab, LyricsResponse, Review, Track } from '../types/album';
import { AlbumCoverArt } from './AlbumCoverArt';
import { TurntablePlayer } from './TurntablePlayer';

interface StudioViewProps {
  album: Album;
  reviews: Review[];
  currentSide: 'A' | 'B';
  currentTrackIndex: number;
  isPlaying: boolean;
  isAudioOn: boolean;
  onSwitchSide: (side: 'A' | 'B') => void;
  onSelectTrack: (idx: number) => void;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onToggleAudio: () => void;
  onSubmitReview: (albumId: string, review: { user: string; rating: number; tags: string[]; comment: string }) => Promise<void>;
}

const MOOD_TAG_OPTIONS = ['시대를초월한명반', '사운드미학', '새벽감성', '트랙서사완벽'];

function stripLrcTimestamps(synced: string): string {
  return synced
    .split('\n')
    .map((line) => line.replace(/\[\d{2}:\d{2}(?:\.\d{2,3})?\]\s*/g, '').trim())
    .join('\n')
    .trim();
}

export function StudioView({
  album,
  reviews,
  currentSide,
  currentTrackIndex,
  isPlaying,
  isAudioOn,
  onSwitchSide,
  onSelectTrack,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onToggleAudio,
  onSubmitReview,
}: StudioViewProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>('tracks');
  const [lyricsData, setLyricsData] = useState<LyricsResponse | null>(null);
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const [lyricsError, setLyricsError] = useState<string | null>(null);
  const [lyricsReloadNonce, setLyricsReloadNonce] = useState(0);

  // Review Form State
  const [ratingInput, setRatingInput] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [reviewerName, setReviewerName] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const currentTrack: Track = album.tracks[currentTrackIndex] ?? album.tracks[0];

  // Reset tab to tracks when album changes
  useEffect(() => {
    setActiveTab('tracks');
  }, [album.album_id]);

  // Fetch In-App Live Lyrics via Server Proxy (/api/lyrics)
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    async function loadLyrics() {
      if (!currentTrack) return;
      if (currentTrack.credits.lyrics === '-') {
        setLyricsData({
          found: false,
          lyrics: null,
          syncedLyrics: null,
          source: '인스트루멘탈 트랙',
        });
        setLyricsLoading(false);
        setLyricsError(null);
        return;
      }

      setLyricsLoading(true);
      setLyricsError(null);

      try {
        const params = new URLSearchParams({
          artist: album.artist,
          artistEn: album.artist_en,
          title: currentTrack.title,
        });
        const res = await fetch(`/api/lyrics?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error('가사 데이터를 불러오지 못했습니다.');
        }
        const json = (await res.json()) as LyricsResponse;
        if (!cancelled) {
          setLyricsData(json);
        }
      } catch (err) {
        if (!cancelled && (err as Error).name !== 'AbortError') {
          setLyricsError('실시간 가사 서버 응답이 지연되고 있습니다.');
          setLyricsData(null);
        }
      } finally {
        if (!cancelled) {
          setLyricsLoading(false);
        }
      }
    }

    void loadLyrics();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [album.album_id, album.artist, album.artist_en, currentTrack, lyricsReloadNonce]);

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return album.rating;
    const sum = reviews.reduce((acc, item) => acc + item.rating, 0);
    return Number((sum / reviews.length).toFixed(1));
  }, [album.rating, reviews]);

  const resolvedLyricsText = useMemo(() => {
    if (!lyricsData?.found) return null;
    if (lyricsData.lyrics && lyricsData.lyrics.trim()) return lyricsData.lyrics.trim();
    if (lyricsData.syncedLyrics && lyricsData.syncedLyrics.trim()) {
      return stripLrcTimestamps(lyricsData.syncedLyrics);
    }
    return null;
  }, [lyricsData]);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag].slice(0, 4)
    );
  };

  const handleReviewFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = reviewComment.trim();
    if (!trimmed || submittingReview) return;

    setSubmittingReview(true);
    try {
      await onSubmitReview(album.album_id, {
        user: reviewerName.trim() || 'vinyl_digger',
        rating: ratingInput,
        tags: selectedTags.length > 0 ? selectedTags : ['디깅리뷰'],
        comment: trimmed,
      });
      setReviewComment('');
      setSelectedTags([]);
      setRatingInput(5);
    } finally {
      setSubmittingReview(false);
    }
  };

  const trackNumStr = String(currentTrack.no).padStart(2, '0');

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pb-6">
      {/* LEFT COLUMN: VIRTUAL TURNTABLE STUDIO (5 cols) */}
      <div className="lg:col-span-5">
        <TurntablePlayer
          album={album}
          currentTrack={currentTrack}
          currentTrackIndex={currentTrackIndex}
          currentSide={currentSide}
          isPlaying={isPlaying}
          isAudioOn={isAudioOn}
          onSwitchSide={onSwitchSide}
          onTogglePlay={onTogglePlay}
          onPrevTrack={onPrevTrack}
          onNextTrack={onNextTrack}
          onToggleAudio={onToggleAudio}
        />
      </div>

      {/* RIGHT COLUMN: DIGITAL LINER NOTES & IN-APP LYRICS (7 cols) */}
      <div className="lg:col-span-7 bg-[#131318] border border-white/[0.08] rounded-2xl p-5 sm:p-6 flex flex-col min-h-[600px]">
        {/* Album Header */}
        <div className="flex flex-col sm:flex-row gap-4 pb-5 border-b border-white/[0.08]">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl shrink-0 border border-white/10 overflow-hidden">
            <AlbumCoverArt album={album} size="mini" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
                <span className="font-mono tabular-nums text-[#E5A93C] font-semibold">
                  {album.release_year}
                </span>
                <span aria-hidden="true">·</span>
                <span>{album.genre.join(' / ')}</span>
              </div>

              <div className="text-xs font-mono tabular-nums text-[#F4F4F6]">
                <span className="text-[#E5A93C] mr-1">★</span>
                <span className="font-semibold">{averageRating.toFixed(1)}</span>
                <span className="text-[#9CA3AF]"> / 5.0</span>
              </div>
            </div>

            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#F4F4F6] tracking-tight truncate">
              {album.title}
            </h2>
            <p className="text-sm text-[#F4F4F6]/85 font-medium mt-0.5">
              {album.artist} ({album.artist_en})
            </p>
            <p className="text-xs text-[#9CA3AF] mt-2">{album.main_credits}</p>
          </div>
        </div>

        {/* 3-Tab Liner Note Switcher */}
        <div
          role="tablist"
          aria-label="라이너 노트 섹션"
          className="flex items-center gap-2 my-4 border-b border-white/[0.08] pb-3 overflow-x-auto no-scrollbar"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'tracks'}
            onClick={() => setActiveTab('tracks')}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'tracks'
                ? 'bg-[#E5A93C] text-[#0B0B0E]'
                : 'text-[#9CA3AF] hover:text-[#F4F4F6] hover:bg-white/[0.04]'
            }`}
          >
            수록곡 & 실시간 가사
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'story'}
            onClick={() => setActiveTab('story')}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'story'
                ? 'bg-[#E5A93C] text-[#0B0B0E]'
                : 'text-[#9CA3AF] hover:text-[#F4F4F6] hover:bg-white/[0.04]'
            }`}
          >
            앨범 해석 & 서사
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'reviews'}
            onClick={() => setActiveTab('reviews')}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'reviews'
                ? 'bg-[#E5A93C] text-[#0B0B0E]'
                : 'text-[#9CA3AF] hover:text-[#F4F4F6] hover:bg-white/[0.04]'
            }`}
          >
            평점 & 감상평 ({reviews.length})
          </button>
        </div>

        {/* TAB 1: TRACKLIST & IN-APP LIVE LYRICS VIEWER */}
        {activeTab === 'tracks' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 flex-1">
            {/* Side A & Side B Tracklist */}
            <div className="md:col-span-5 flex flex-col gap-4 max-h-[430px] overflow-y-auto pr-1">
              {(['A', 'B'] as const).map((side) => {
                const sideTracks = album.tracks
                  .map((t, globalIdx) => ({ ...t, globalIdx }))
                  .filter((t) => t.side === side);
                if (sideTracks.length === 0) return null;

                return (
                  <div key={side}>
                    <div className="flex items-center justify-between text-xs font-mono text-[#9CA3AF] pb-1.5 mb-1.5 border-b border-white/[0.06]">
                      <span className="text-[#E5A93C] font-semibold">SIDE {side}</span>
                      <span className="tabular-nums">{sideTracks.length} TRACKS</span>
                    </div>

                    <div className="flex flex-col gap-1">
                      {sideTracks.map((track) => {
                        const isSelected = track.globalIdx === currentTrackIndex;
                        const num = String(track.no).padStart(2, '0');
                        return (
                          <button
                            key={`${track.side}-${track.no}`}
                            type="button"
                            onClick={() => onSelectTrack(track.globalIdx)}
                            className={`w-full text-left px-3 py-2 rounded-lg transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                              isSelected
                                ? 'bg-[#1B1B22] text-[#F4F4F6] border border-[#E5A93C]/45'
                                : 'text-[#9CA3AF] hover:bg-white/[0.04] hover:text-[#F4F4F6] border border-transparent'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`text-xs font-mono tabular-nums ${
                                  isSelected ? 'text-[#E5A93C] font-bold' : 'text-[#9CA3AF]/60'
                                }`}
                              >
                                {num}
                              </span>
                              <span className="text-xs sm:text-sm font-medium truncate">
                                {track.title}
                              </span>
                            </div>
                            <span className="text-xs font-mono tabular-nums opacity-65 shrink-0">
                              {track.duration}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* In-App Live Lyrics & Track Credits Inspector */}
            <div className="md:col-span-7 bg-[#0B0B0E] border border-white/[0.08] rounded-xl p-4 sm:p-5 flex flex-col justify-between max-h-[430px] overflow-y-auto">
              <div>
                {/* Track Header */}
                <div className="flex items-start justify-between gap-3 pb-3 mb-3.5 border-b border-white/[0.08]">
                  <div className="min-w-0">
                    <span className="text-xs font-mono tabular-nums text-[#E5A93C]">
                      SIDE {currentTrack.side} · TRACK {trackNumStr}
                    </span>
                    <h4 className="text-base sm:text-lg font-bold text-[#F4F4F6] mt-0.5 leading-snug">
                      {currentTrack.title}
                    </h4>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[#9CA3AF] shrink-0 pt-1">
                    {currentTrack.duration}
                  </span>
                </div>

                {/* Editorial Pull Quote & Narrative (Hairline Top/Bottom Dividers) */}
                <div className="py-3 border-y border-white/[0.08] mb-4">
                  <p className="font-serif italic text-base sm:text-lg text-[#F4F4F6] leading-relaxed">
                    {currentTrack.quote}
                  </p>
                  <p className="text-xs text-[#9CA3AF] leading-relaxed mt-2">
                    {currentTrack.story}
                  </p>
                </div>

                {/* In-App Live Lyrics Section */}
                <div className="mb-4">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="text-xs font-semibold text-[#F4F4F6]">
                      인앱 실시간 가사
                    </span>
                    <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
                      <span>{lyricsData?.source ?? '가사 조회 중'}</span>
                      <button
                        type="button"
                        onClick={() => setLyricsReloadNonce((n) => n + 1)}
                        aria-label="가사 새로고침"
                        className="p-1 rounded hover:bg-white/[0.06] text-[#9CA3AF] hover:text-[#F4F4F6] transition-colors cursor-pointer"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${lyricsLoading ? 'animate-spin' : ''}`} />
                      </button>
                    </div>
                  </div>

                  {lyricsLoading ? (
                    <div className="space-y-2 py-2" aria-busy="true">
                      <div className="h-3 bg-white/[0.06] rounded w-3/4" />
                      <div className="h-3 bg-white/[0.06] rounded w-5/6" />
                      <div className="h-3 bg-white/[0.06] rounded w-2/3" />
                      <div className="h-3 bg-white/[0.06] rounded w-4/5" />
                    </div>
                  ) : lyricsError ? (
                    <p className="text-xs text-[#9CA3AF] leading-relaxed py-2">
                      {lyricsError} 상단의 새로고침 버튼으로 다시 시도하거나, 라이너 노트 코멘트를 참고해 주세요.
                    </p>
                  ) : resolvedLyricsText ? (
                    <div className="text-xs sm:text-sm text-[#F4F4F6]/90 leading-7 whitespace-pre-line font-normal pr-1">
                      {resolvedLyricsText}
                    </div>
                  ) : (
                    <p className="text-xs text-[#9CA3AF] leading-relaxed py-2">
                      {currentTrack.credits.lyrics === '-'
                        ? '가사가 없는 연주(Instrumental) 인터루드 트랙입니다.'
                        : '공개 가사 데이터베이스에서 해당 트랙의 전문을 찾지 못했습니다. 상단의 핵심 구절과 곡 해설을 통해 트랙의 서사를 감상해 보세요.'}
                    </p>
                  )}
                </div>
              </div>

              {/* Songwriter / Composer / Arranger Credits */}
              <div className="pt-3 border-t border-white/[0.08] grid grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-[#9CA3AF] block mb-0.5">작사</span>
                  <span className="text-[#F4F4F6] font-medium break-words">
                    {currentTrack.credits.lyrics}
                  </span>
                </div>
                <div>
                  <span className="text-[#9CA3AF] block mb-0.5">작곡</span>
                  <span className="text-[#F4F4F6] font-medium break-words">
                    {currentTrack.credits.composed}
                  </span>
                </div>
                <div>
                  <span className="text-[#9CA3AF] block mb-0.5">편곡</span>
                  <span className="text-[#F4F4F6] font-medium break-words">
                    {currentTrack.credits.arranged}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: EDITORIAL ALBUM INTERPRETATION */}
        {activeTab === 'story' && (
          <div className="flex flex-col gap-6 flex-1 max-h-[430px] overflow-y-auto pr-2">
            <article className="max-w-prose">
              <p className="text-xs uppercase tracking-widest text-[#E5A93C] mb-2">
                Editorial Liner Notes
              </p>
              <h4 className="font-serif text-2xl sm:text-3xl font-bold text-[#F4F4F6] leading-snug mb-4">
                {album.interpretation.headline}
              </h4>
              <div className="text-sm text-[#9CA3AF] leading-7 whitespace-pre-line first-letter:text-4xl first-letter:font-serif first-letter:font-bold first-letter:text-[#E5A93C] first-letter:float-left first-letter:mr-3 first-letter:leading-none">
                {album.interpretation.body}
              </div>
            </article>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-5 border-t border-white/[0.08]">
              <div>
                <h5 className="text-xs font-semibold text-[#E5A93C] mb-1.5">
                  사운드 및 프로덕션 포인트
                </h5>
                <p className="text-xs sm:text-sm text-[#9CA3AF] leading-relaxed">
                  {album.interpretation.sound_point}
                </p>
              </div>
              <div>
                <h5 className="text-xs font-semibold text-[#E5A93C] mb-1.5">
                  바이닐 감상 포인트
                </h5>
                <p className="text-xs sm:text-sm text-[#9CA3AF] leading-relaxed">
                  {album.interpretation.vinyl_point}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: RATINGS & COMMUNITY REVIEWS */}
        {activeTab === 'reviews' && (
          <div className="flex flex-col gap-4 flex-1">
            {/* Rating & Comment Form */}
            <form
              onSubmit={handleReviewFormSubmit}
              className="bg-[#0B0B0E] border border-white/[0.08] rounded-xl p-4 flex flex-col gap-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                {/* 5-Star Rating Selector */}
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-[#F4F4F6] mr-1">내 평점</span>
                  <div className="flex items-center gap-1" role="group" aria-label="별점 선택">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRatingInput(star)}
                        aria-label={`${star}점`}
                        className="p-0.5 cursor-pointer transition-transform hover:scale-110"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            star <= ratingInput
                              ? 'fill-[#E5A93C] text-[#E5A93C]'
                              : 'text-[#9CA3AF]/40'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[#E5A93C] ml-1">
                    {ratingInput.toFixed(1)}
                  </span>
                </div>

                {/* Interactive Mood Tag Buttons */}
                <div className="flex flex-wrap gap-1.5">
                  {MOOD_TAG_OPTIONS.map((tag) => {
                    const active = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={`px-2.5 py-1 rounded-md text-xs whitespace-nowrap transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#E5A93C] text-[#0B0B0E] font-semibold'
                            : 'bg-[#131318] text-[#9CA3AF] hover:text-[#F4F4F6] border border-white/10'
                        }`}
                      >
                        #{tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  placeholder="닉네임"
                  maxLength={24}
                  aria-label="닉네임"
                  className="sm:w-32 px-3 py-2 rounded-lg bg-[#131318] border border-white/10 text-xs sm:text-sm text-[#F4F4F6] placeholder-[#9CA3AF]/55 focus:outline-none focus:border-[#E5A93C]"
                />
                <input
                  type="text"
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="가사, 트랙 흐름, 사운드에 대한 감상평을 남겨주세요"
                  maxLength={220}
                  aria-label="감상평 내용"
                  className="flex-1 px-3 py-2 rounded-lg bg-[#131318] border border-white/10 text-xs sm:text-sm text-[#F4F4F6] placeholder-[#9CA3AF]/55 focus:outline-none focus:border-[#E5A93C]"
                />
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-4 py-2 rounded-lg bg-[#E5A93C] hover:bg-[#ebb754] disabled:opacity-50 text-[#0B0B0E] font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {submittingReview ? '등록 중' : '리뷰 등록'}
                </button>
              </div>
            </form>

            {/* Reviews List (Unboxed Metadata) */}
            <div className="flex flex-col divide-y divide-white/[0.08] max-h-[265px] overflow-y-auto pr-1">
              {reviews.map((rev, index) => (
                <div key={rev.id ?? `${rev.user}-${index}`} className="py-3.5 first:pt-1">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2 text-xs flex-wrap">
                      <span className="font-semibold text-[#F4F4F6]">@{rev.user}</span>
                      <span aria-hidden="true" className="text-[#9CA3AF]">
                        ·
                      </span>
                      <span className="font-mono tabular-nums text-[#E5A93C]">
                        ★ {rev.rating.toFixed(1)}
                      </span>
                      {rev.tags && rev.tags.length > 0 && (
                        <>
                          <span aria-hidden="true" className="text-[#9CA3AF]">
                            ·
                          </span>
                          <span className="text-[#9CA3AF]">
                            {rev.tags.map((t) => (t.startsWith('#') ? t : `#${t}`)).join(' ')}
                          </span>
                        </>
                      )}
                    </div>
                    <span className="text-xs text-[#9CA3AF]/70 shrink-0">{rev.date}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#9CA3AF] leading-relaxed">
                    {rev.comment}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
