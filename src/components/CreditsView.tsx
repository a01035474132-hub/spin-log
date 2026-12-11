import { ArrowLeft } from 'lucide-react';

interface CreditsViewProps {
  totalAlbums: number;
  onBackToCrate: () => void;
}

export function CreditsView({ totalAlbums, onBackToCrate }: CreditsViewProps) {
  return (
    <section className="max-w-4xl mx-auto py-4 sm:py-6 flex flex-col gap-6">
      <div className="bg-[#131318] border border-white/[0.08] rounded-2xl p-5 sm:p-8 flex flex-col gap-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#E5A93C] mb-1.5">
              Archive Credits &amp; Attribution
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#F4F4F6] tracking-tight">
              Credits
            </h1>
            <p className="text-xs sm:text-sm text-[#9CA3AF] mt-1">
              SPIN:LOG 아카이브의 기획·제작 역할 분담, 데이터 출처 및 AI 활용 고지입니다.
            </p>
          </div>

          <button
            type="button"
            onClick={onBackToCrate}
            className="px-4 py-2.5 rounded-lg bg-[#1B1B22] hover:bg-[#24242D] border border-white/15 text-xs sm:text-sm font-medium text-[#F4F4F6] transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93C]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>크레이트로 돌아가기</span>
          </button>
        </div>

        {/* 2x2 Editorial Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* 1. 내가 한 일 */}
          <article className="bg-[#0B0B0E] border border-white/[0.08] rounded-xl p-5 flex flex-col gap-2.5">
            <h2 className="text-sm font-semibold text-[#E5A93C]">내가 한 일 (기획 및 큐레이션)</h2>
            <ul className="text-xs sm:text-sm text-[#9CA3AF] leading-relaxed space-y-2 list-disc list-inside">
              <li>
                디지털 레코드 샵 <strong className="text-[#F4F4F6]">SPIN:LOG</strong> 서비스 비전,
                무마찰 디깅·인앱 완결형 감상·서사 중심 큐레이션 3대 UX 원칙 수립
              </li>
              <li>
                한국 힙합·인디 록·포크·K-POP 명반 <span className="tabular-nums">{totalAlbums}</span>장
                직접 선정 및 아티스트·장르 구조화
              </li>
              <li>
                3D LP 슬라이드, Side A/B 턴테이블 스튜디오, 인앱 실시간 가사·평점·댓글 커뮤니티
                요구사항 정의 및 검수
              </li>
            </ul>
          </article>

          {/* 2. AI가 한 일 */}
          <article className="bg-[#0B0B0E] border border-white/[0.08] rounded-xl p-5 flex flex-col gap-2.5">
            <h2 className="text-sm font-semibold text-[#E5A93C]">AI가 한 일 (구현 및 엔지니어링)</h2>
            <ul className="text-xs sm:text-sm text-[#9CA3AF] leading-relaxed space-y-2 list-disc list-inside">
              <li>
                React, TypeScript, Tailwind CSS 기반 3D LP 크레이트 캐러셀 및 턴테이블·톤암
                인터랙션 구현
              </li>
              <li>
                Express 백엔드 가사 프록시(<code className="font-mono text-[#F4F4F6]">/api/lyrics</code>),
                리뷰 저장 API 및 GitHub Pages 정적 호스팅 폴백 로직 작성
              </li>
              <li>
                <span className="tabular-nums">{totalAlbums}</span>장 음반의 수록곡·크레딧·라이너 노트
                데이터 구조화 및 Web Audio API 바이닐 사운드 합성 구현
              </li>
            </ul>
          </article>

          {/* 3. 출처 */}
          <article className="bg-[#0B0B0E] border border-white/[0.08] rounded-xl p-5 flex flex-col gap-2.5">
            <h2 className="text-sm font-semibold text-[#E5A93C]">출처 (데이터 및 리소스)</h2>
            <ul className="text-xs sm:text-sm text-[#9CA3AF] leading-relaxed space-y-2 list-disc list-inside">
              <li>
                <strong className="text-[#F4F4F6]">실시간 가사 API:</strong>{' '}
                <a
                  href="https://lrclib.net"
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-white/30 hover:text-[#E5A93C] transition-colors"
                >
                  LRCLIB
                </a>{' '}
                공개 가사 데이터베이스 (및 서버 환경 설정 시 Musixmatch API)
              </li>
              <li>
                <strong className="text-[#F4F4F6]">음반·크레딧 메타데이터:</strong> 각 음반 공식
                라이너 노트·유통사 크레딧 및 한국대중음악상 아카이브 공개 자료 참고
              </li>
              <li>
                <strong className="text-[#F4F4F6]">타이포그래피·아이콘:</strong> Pretendard,
                Cormorant Garamond, Plus Jakarta Sans, JetBrains Mono, Lucide Icons
              </li>
            </ul>
          </article>

          {/* 4. AI로 만든 이미지 표시 */}
          <article className="bg-[#0B0B0E] border border-white/[0.08] rounded-xl p-5 flex flex-col gap-2.5">
            <h2 className="text-sm font-semibold text-[#E5A93C]">AI로 만든 이미지 표시</h2>
            <p className="text-xs sm:text-sm text-[#9CA3AF] leading-relaxed">
              현재 SPIN:LOG에 표시되는 모든 앨범 슬리브(재킷)와 컬러 바이닐 디스크 그래픽은{' '}
              <strong className="text-[#F4F4F6]">AI 생성 이미지를 사용하지 않고</strong> 순수 CSS
              그라데이션과 SVG/HTML 기하학 도형으로 코드 렌더링되었습니다.
            </p>
            <p className="text-xs text-[#9CA3AF]/85 leading-relaxed pt-1 border-t border-white/[0.06]">
              AI 생성 이미지 사용 여부: <span className="text-[#F4F4F6] font-medium">해당 없음 (0장 · 순수 CSS/SVG 그래픽)</span>
              <br />
              추후 AI 이미지 생성 모델로 제작한 아트워크를 추가할 경우, 해당 이미지 하단과 본
              Credits 영역에 &ldquo;AI로 만든 이미지&rdquo; 출처 표기를 명시합니다.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}
