import { useState } from 'react'
import { CutterPanel } from './components/CutterPanel'
import { MergePanel } from './components/MergePanel'
import { supportsFSA } from './lib/fileSystem'

type Tab = 'cut' | 'merge'

const TABS: { id: Tab; title: string; sub: string }[] = [
  { id: 'cut', title: 'GIF 분할', sub: 'GIF · WebP → PNG 프레임' },
  { id: 'merge', title: 'GIF 병합', sub: '이미지 시퀀스 → GIF' },
]

export default function App() {
  const [tab, setTab] = useState<Tab>('cut')

  return (
    <div className="mx-auto flex min-h-full max-w-5xl flex-col px-5 py-8 sm:px-8">
      {/* 헤더 */}
      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <Logo />
            <h1 className="font-mono text-2xl font-bold tracking-tight">
              GIF<span className="text-[var(--color-acid)]">.</span>STUDIO
            </h1>
          </div>
          <p className="mt-2 max-w-md text-sm text-[var(--color-muted)]">
            GIF/WebP 분할과 GIF 병합을 브라우저에서 한 번에. 설치 없이, 파일은 내 기기를 벗어나지
            않습니다.
          </p>
        </div>
        <span
          className={`self-start rounded-full border px-3 py-1 font-mono text-[11px] tracking-wider sm:self-auto ${
            supportsFSA
              ? 'border-[var(--color-acid)]/40 text-[var(--color-acid)]'
              : 'border-amber-400/40 text-amber-400'
          }`}
        >
          {supportsFSA ? '● 폴더 저장 지원' : '● ZIP 모드'}
        </span>
      </header>

      {/* 탭 */}
      <nav className="mb-7 flex gap-1 rounded-xl border border-[var(--color-line)] bg-[var(--color-surface)] p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 rounded-lg px-4 py-3 text-left transition ${
              tab === t.id
                ? 'bg-[var(--color-surface-2)] ring-1 ring-[var(--color-acid)]/30'
                : 'hover:bg-[var(--color-surface-2)]/50'
            }`}
          >
            <span
              className={`block font-mono text-sm font-bold tracking-wide ${
                tab === t.id ? 'text-[var(--color-acid)]' : 'text-[var(--color-fg)]'
              }`}
            >
              {t.title}
            </span>
            <span className="block font-mono text-[11px] text-[var(--color-muted)]">{t.sub}</span>
          </button>
        ))}
      </nav>

      {/* 본문 */}
      <main key={tab} className="animate-rise flex-1">
        {tab === 'cut' ? <CutterPanel /> : <MergePanel />}
      </main>

      {/* 푸터 */}
      <footer className="mt-10 border-t border-[var(--color-line)] pt-5 font-mono text-[11px] text-[var(--color-muted)]">
        브라우저 내 처리 · 서버 업로드 없음 · WebCodecs &amp; File System Access API · Chrome / Edge
        권장
      </footer>
    </div>
  )
}

function Logo() {
  return (
    <svg width="30" height="30" viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="14" fill="var(--color-surface-2)" />
      <rect x="14" y="14" width="14" height="14" rx="2" fill="var(--color-acid)" />
      <rect x="34" y="14" width="14" height="14" rx="2" fill="var(--color-muted)" />
      <rect x="14" y="34" width="14" height="14" rx="2" fill="var(--color-muted)" />
      <rect x="34" y="34" width="14" height="14" rx="2" fill="var(--color-acid)" />
    </svg>
  )
}
