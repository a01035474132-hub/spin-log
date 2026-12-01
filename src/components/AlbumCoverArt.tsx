import { Album } from '../types/album';

interface AlbumCoverArtProps {
  album: Album;
  size?: 'mini' | 'carousel';
}

export function AlbumCoverArt({ album, size = 'carousel' }: AlbumCoverArtProps) {
  const { cover_style, title, artist_en, release_year } = album;
  const isMini = size === 'mini';

  return (
    <div
      className={`w-full h-full relative flex flex-col justify-between select-none overflow-hidden ${
        isMini ? 'p-2.5' : 'p-3.5 sm:p-4'
      }`}
      style={{ background: cover_style.bg }}
    >
      {/* Procedural Geometric / Editorial Motif */}
      {cover_style.motif === 'circle-minimal' && (
        <div className="absolute inset-0 flex items-center justify-center opacity-35 pointer-events-none">
          <div className="w-3/4 h-3/4 rounded-full border border-white/40" />
          <div className="w-1/2 h-1/2 rounded-full border border-white/25 absolute" />
        </div>
      )}

      {cover_style.motif === 'editorial-frame' && (
        <div className="absolute inset-2.5 border border-white/25 pointer-events-none" />
      )}

      {cover_style.motif === 'vintage-arch' && (
        <div className="absolute inset-x-4 bottom-0 h-3/4 rounded-t-full border-t border-x border-white/30 pointer-events-none" />
      )}

      {cover_style.motif === 'geometric-grid' && (
        <div
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, #FFFFFF 1px, transparent 1px), linear-gradient(to bottom, #FFFFFF 1px, transparent 1px)',
            backgroundSize: '16px 16px',
          }}
        />
      )}

      {cover_style.motif === 'letter-lines' && (
        <div className="absolute inset-x-3 top-1/2 space-y-1.5 opacity-20 pointer-events-none">
          <div className="h-px bg-white w-full" />
          <div className="h-px bg-white w-4/5" />
        </div>
      )}

      <div className="relative z-10 flex items-center justify-between">
        <span
          className={`${isMini ? 'text-[8px]' : 'text-[10px]'} font-mono tabular-nums tracking-widest uppercase font-semibold`}
          style={{ color: cover_style.accent }}
        >
          {release_year}
        </span>
        <span className={`${isMini ? 'text-[8px]' : 'text-[10px]'} font-mono tracking-widest opacity-55`}>
          LP
        </span>
      </div>

      <div className="relative z-10 my-auto">
        <p
          className={`${isMini ? 'text-[7px]' : 'text-[10px]'} uppercase tracking-[0.18em] text-white/75 mb-0.5 truncate`}
        >
          {artist_en}
        </p>
        <h3
          className={`${
            isMini ? 'text-[11px]' : 'text-base sm:text-lg'
          } font-bold text-white leading-tight tracking-tight line-clamp-2`}
        >
          {title}
        </h3>
      </div>

      <div className="relative z-10 border-t border-white/15 pt-1 flex items-center justify-between">
        <span className={`${isMini ? 'text-[7px]' : 'text-[9px]'} font-mono tracking-wider text-white/60 truncate`}>
          {cover_style.edition}
        </span>
      </div>
    </div>
  );
}
