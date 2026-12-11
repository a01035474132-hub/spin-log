import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { GenreGroup } from '../types/album';

interface HeaderProps {
  mode: 'lobby' | 'studio' | 'credits';
  activeGenre: GenreGroup;
  onSelectGenre: (genre: GenreGroup) => void;
  onGoHome: () => void;
  onOpenCredits: () => void;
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
  onOpenCredits,
  onRandomPick,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavGenre = (genre: GenreGroup) => {
    onSelectGenre(genre);
    if (mode !== 'lobby') onGoHome();
    setMobileMenuOpen(false);
  };

  const handleOpenCredits = () => {
    onOpenCredits();
    setMobileMenuOpen(false);
  };

  return (
    <header className="w-full border-b border-white/[0.08] bg-[#0B0B0E]/90 backdrop-blur-xl sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => {
            onGoHome();
            setMobileMenuOpen(false);
          }}
          className="font-serif text-2xl font-bold tracking-wider text-[#F4F4F6] hover:text-[#E5A93C] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93C] rounded"
        >
          SPIN:LOG
        </button>

        {/* Zone 2: Clean Single-Line Navigation Links (Desktop) */}
        <nav
          aria-label="아카이브 카테고리"
          className="hidden md:flex items-center gap-6 lg:gap-7 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = mode === 'lobby' && activeGenre === item.genre;
            return (
              <button
                key={item.genre}
                type="button"
                onClick={() => handleNavGenre(item.genre)}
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
          <button
            type="button"
            onClick={handleOpenCredits}
            className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93C] ${
              mode === 'credits'
                ? 'text-[#F4F4F6] border-[#E5A93C]'
                : 'text-[#9CA3AF] border-transparent hover:text-[#F4F4F6] hover:border-white/25'
            }`}
          >
            Credits
          </button>
        </nav>

        {/* Zone 3: Primary Action (+ Mobile Nav Toggle) */}
        <div className="flex items-center gap-2 shrink-0">
          {mode !== 'lobby' ? (
            <button
              type="button"
              onClick={() => {
                onGoHome();
                setMobileMenuOpen(false);
              }}
              className="px-3.5 sm:px-4 py-2 rounded-lg bg-[#1B1B22] hover:bg-[#24242D] border border-white/15 text-xs sm:text-sm font-medium text-[#F4F4F6] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93C]"
            >
              크레이트로 돌아가기
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onRandomPick();
                setMobileMenuOpen(false);
              }}
              className="px-3.5 sm:px-4 py-2 rounded-lg bg-[#E5A93C] hover:bg-[#ebb754] text-xs sm:text-sm font-semibold text-[#0B0B0E] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F4F6]"
            >
              오늘의 LP 꺼내기
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? '메뉴 닫기' : '메뉴 열기'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden w-10 h-10 rounded-lg bg-[#131318] border border-white/10 flex items-center justify-center text-[#F4F4F6] hover:border-[#E5A93C]/50 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <nav
          aria-label="모바일 내비게이션"
          className="md:hidden border-t border-white/[0.08] bg-[#131318] px-4 py-3 flex flex-wrap gap-2"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = mode === 'lobby' && activeGenre === item.genre;
            return (
              <button
                key={item.genre}
                type="button"
                onClick={() => handleNavGenre(item.genre)}
                className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#E5A93C] text-[#0B0B0E] font-semibold'
                    : 'bg-[#0B0B0E] text-[#9CA3AF] hover:text-[#F4F4F6] border border-white/10'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleOpenCredits}
            className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              mode === 'credits'
                ? 'bg-[#E5A93C] text-[#0B0B0E] font-semibold'
                : 'bg-[#0B0B0E] text-[#9CA3AF] hover:text-[#F4F4F6] border border-white/10'
            }`}
          >
            Credits
          </button>
        </nav>
      )}
    </header>
  );
}
