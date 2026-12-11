import { Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { Album, Track } from '../types/album';

interface TurntablePlayerProps {
  album: Album;
  currentTrack: Track;
  currentTrackIndex: number;
  currentSide: 'A' | 'B';
  isPlaying: boolean;
  isAudioOn: boolean;
  onSwitchSide: (side: 'A' | 'B') => void;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onToggleAudio: () => void;
}

export function TurntablePlayer({
  album,
  currentTrack,
  currentTrackIndex,
  currentSide,
  isPlaying,
  isAudioOn,
  onSwitchSide,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onToggleAudio,
}: TurntablePlayerProps) {
  const totalTracks = album.tracks.length;
  const progressRatio = currentTrackIndex / Math.max(1, totalTracks - 1);
  const tonearmAngle = isPlaying ? 21 + progressRatio * 13 : 0;
  const trackNumStr = String(currentTrack.no).padStart(2, '0');

  return (
    <div className="bg-[#131318] border border-white/[0.08] rounded-2xl p-5 sm:p-6 flex flex-col items-center">
      {/* Top Status & Side A/B Switch */}
      <div className="w-full flex items-center justify-between gap-2 mb-4">
        <span className="text-xs font-mono tabular-nums tracking-wider text-[#9CA3AF]">
          {isPlaying ? '33 ⅓ RPM · 재생 중' : '일시정지 · 톤암 대기'}
        </span>

        <div
          role="group"
          aria-label="레코드 앞뒷면 전환"
          className="inline-flex rounded-lg bg-[#0B0B0E] p-1 border border-white/[0.08]"
        >
          <button
            type="button"
            onClick={() => onSwitchSide('A')}
            className={`px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              currentSide === 'A'
                ? 'bg-[#E5A93C] text-[#0B0B0E]'
                : 'text-[#9CA3AF] hover:text-[#F4F4F6]'
            }`}
          >
            SIDE A
          </button>
          <button
            type="button"
            onClick={() => onSwitchSide('B')}
            className={`px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              currentSide === 'B'
                ? 'bg-[#E5A93C] text-[#0B0B0E]'
                : 'text-[#9CA3AF] hover:text-[#F4F4F6]'
            }`}
          >
            SIDE B
          </button>
        </div>
      </div>

      {/* Turntable Platter & Tonearm */}
      <div className="relative w-full max-w-[310px] aspect-square my-1 flex items-center justify-center">
        <div className="absolute inset-1 rounded-full bg-gradient-to-br from-[#23232A] to-[#101014] border border-white/10 shadow-[inset_0_2px_12px_rgba(0,0,0,0.9)]" />

        {/* Spinning Vinyl Disc */}
        <div
          className={`vinyl-disc w-[88%] h-[88%] flex items-center justify-center relative ${
            isPlaying ? 'spinning' : 'paused-spin'
          }`}
          style={{ background: album.vinyl_color_css }}
        >
          <div className="vinyl-grooves" />
          <div className="vinyl-sheen" />

          {/* Center Record Label */}
          <div
            className="w-[34%] h-[34%] rounded-full border-4 border-black/40 flex flex-col items-center justify-center text-center p-2 shadow-inner relative overflow-hidden z-10"
            style={{ background: album.label_bg, color: album.label_text }}
          >
            <span className="text-[8px] font-mono uppercase tracking-widest opacity-80">
              SIDE {currentSide}
            </span>
            <p className="text-[10px] font-bold leading-tight line-clamp-2 mt-0.5">
              {album.title}
            </p>
            <span className="text-[8px] opacity-75 mt-0.5 truncate max-w-full">
              {album.artist_en}
            </span>
            <div className="w-3 h-3 rounded-full bg-[#0B0B0E] border border-white/20 absolute shadow-inner" />
          </div>
        </div>

        {/* Tonearm SVG */}
        <div
          className="tonearm-assembly absolute inset-0 pointer-events-none z-20"
          style={{ transform: `rotate(${tonearmAngle}deg)` }}
        >
          <svg
            viewBox="0 0 300 300"
            className="w-full h-full drop-shadow-[0_10px_12px_rgba(0,0,0,0.85)]"
            aria-hidden="true"
          >
            <circle cx="234" cy="54" r="22" fill="#1C1C22" stroke="#3F3F46" strokeWidth="2" />
            <circle cx="234" cy="54" r="12" fill="#27272A" stroke="#E5A93C" strokeWidth="1.5" />
            <circle cx="234" cy="54" r="4" fill="#E5A93C" />
            <rect
              x="225"
              y="18"
              width="18"
              height="16"
              rx="3"
              fill="#3F3F46"
              stroke="#71717A"
              strokeWidth="1"
            />
            <path
              d="M 234 54 L 226 125 Q 222 155 202 178 L 184 198"
              fill="none"
              stroke="#D4D4D8"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <path
              d="M 234 54 L 226 125 Q 222 155 202 178 L 184 198"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.2"
              strokeLinecap="round"
              opacity="0.5"
            />
            <g transform="translate(184, 198) rotate(38)">
              <rect
                x="-5"
                y="-2"
                width="10"
                height="22"
                rx="2"
                fill="#18181B"
                stroke="#E5A93C"
                strokeWidth="1.2"
              />
              <line
                x1="6"
                y1="4"
                x2="11"
                y2="9"
                stroke="#E5A93C"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </g>
          </svg>
        </div>
      </div>

      {/* Now Spinning Track Info */}
      <div className="w-full text-center mt-3 mb-4 px-2">
        <p className="text-xs font-mono tabular-nums tracking-wider text-[#E5A93C]">
          SIDE {currentTrack.side} · TRACK {trackNumStr}
        </p>
        <h3 className="text-lg font-bold text-[#F4F4F6] mt-0.5 truncate">
          {currentTrack.title}
        </h3>
        <p className="text-xs text-[#9CA3AF] mt-1 truncate">
          작사: {currentTrack.credits.lyrics} · 작곡: {currentTrack.credits.composed}
        </p>
      </div>

      {/* Playback & Ambient Vinyl Crackle Controls */}
      <div className="w-full flex flex-wrap sm:flex-nowrap items-center justify-center sm:justify-between gap-3 pt-4 border-t border-white/[0.08]">
        <button
          type="button"
          onClick={onToggleAudio}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs whitespace-nowrap transition-colors cursor-pointer ${
            isAudioOn
              ? 'bg-[rgba(229,169,60,0.14)] border-[#E5A93C]/50 text-[#E5A93C] font-medium'
              : 'bg-[#0B0B0E] border-white/10 text-[#9CA3AF] hover:text-[#F4F4F6]'
          }`}
          title="Web Audio API 아날로그 바이닐 사운드"
        >
          {isAudioOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          <span>{isAudioOn ? '바이닐 사운드 켜짐' : '바이닐 사운드'}</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrevTrack}
            aria-label="이전 트랙"
            className="w-10 h-10 rounded-lg bg-[#0B0B0E] hover:bg-[#1B1B22] border border-white/10 flex items-center justify-center text-[#F4F4F6] transition-colors cursor-pointer"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? '일시정지' : '재생'}
            className="w-11 h-11 rounded-lg bg-[#E5A93C] hover:bg-[#ebb754] text-[#0B0B0E] flex items-center justify-center transition-colors cursor-pointer"
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={onNextTrack}
            aria-label="다음 트랙"
            className="w-10 h-10 rounded-lg bg-[#0B0B0E] hover:bg-[#1B1B22] border border-white/10 flex items-center justify-center text-[#F4F4F6] transition-colors cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>

        <span className="text-xs font-mono text-[#9CA3AF] truncate max-w-[140px] sm:max-w-[115px] text-center sm:text-right">
          {album.vinyl_color_name}
        </span>
      </div>
    </div>
  );
}
