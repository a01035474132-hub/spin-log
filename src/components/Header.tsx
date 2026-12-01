import { GenreGroup } from '../types/album';

interface HeaderProps {
  mode: 'lobby' | 'studio';
  activeGenre: GenreGroup;
  onSelectGenre: (genre: GenreGroup) => void;
  onGoHome: () => void;
  onRandomPick: () => void;
}

const NAV_ITEMS: { label: string; genre: GenreGroup }[] = [
  { label: '전체 아카이브', genre: 'ALL' },
  { label: '힙합 · 재즈', genre: 'HIPHOP' },
  { label: '인디 · 포크', genre: 'INDIE' },
  { label: 'K-POP', genre: 'KPOP' },
];

export function Header({
  mode,
  activeGenre,
  onSelectGenre,
  onGoHome,
  onRandomPick,
}: HeaderProps) {
  return (
    <header className="w-full border-b border-white/[0.08] bg-[#0B0B0E]/90 backdrop-blur-xl sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={onGoHome}
          className="font-serif text-2xl font-bold tracking-wider text-[#F4F4F6] hover:text-[#E5A93C] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93C] rounded"
        >
          SPIN:LOG
        </button>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav
          aria-label="아카이브 카테고리"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = mode === 'lobby' && activeGenre === item.genre;
            return (
              <button
                key={item.genre}
                type="button"
                onClick={() => {
                  onSelectGenre(item.genre);
                  if (mode === 'studio') onGoHome();
                }}
                className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93C] ${
                  isActive
                    ? 'text-[#F4F4F6] border-[#E5A93C]'
                    : 'text-[#9CA3AF] border-transparent hover:text-[#F4F4F6] hover:border-white/25'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          {mode === 'studio' ? (
            <button
              type="button"
              onClick={onGoHome}
              className="px-4 py-2 rounded-lg bg-[#1B1B22] hover:bg-[#24242D] border border-white/15 text-xs sm:text-sm font-medium text-[#F4F4F6] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93C]"
            >
              크레이트로 돌아가기
            </button>
          ) : (
            <button
              type="button"
              onClick={onRandomPick}
              className="px-4 py-2 rounded-lg bg-[#E5A93C] hover:bg-[#ebb754] text-xs sm:text-sm font-semibold text-[#0B0B0E] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F4F6]"
            >
              오늘의 LP 꺼내기
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
