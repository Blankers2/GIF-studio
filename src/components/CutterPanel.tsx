import { useState } from 'react'
import { getGifWorker } from '../lib/gifWorker'
import {
  createFolderSink,
  createZipSink,
  supportsFSA,
  type OutputSink,
} from '../lib/fileSystem'
import {
  ANIM_EXTS,
  extOf,
  readErrorMessage,
  stemOf,
  type LogEntry,
  type VDir,
  type VFile,
} from '../lib/types'
import { FolderPicker } from './FolderPicker'
import {
  GhostButton,
  LogList,
  Panel,
  PrimaryButton,
  ProgressBar,
  SectionLabel,
  Stat,
  Toggle,
} from './ui'

function collectAnimFiles(dir: VDir, out: VFile[] = []): VFile[] {
  for (const f of dir.files) if (ANIM_EXTS.includes(extOf(f.name))) out.push(f)
  for (const d of dir.subdirs) collectAnimFiles(d, out)
  return out
}

function mimeFor(name: string): string {
  return extOf(name) === '.webp' ? 'image/webp' : 'image/gif'
}

type Preview = { url: string; label: string }

export function CutterPanel() {
  const [input, setInput] = useState<VDir | null>(null)
  const [skipExisting, setSkipExisting] = useState(true)
  const [outputMode, setOutputMode] = useState<'folder' | 'zip'>(supportsFSA ? 'folder' : 'zip')
  const [running, setRunning] = useState(false)
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [stats, setStats] = useState({ files: 0, frames: 0, skipped: 0 })
  const [previews, setPreviews] = useState<Preview[]>([])

  const animFiles = input ? collectAnimFiles(input) : []

  function log(level: LogEntry['level'], message: string) {
    setLogs((prev) => [...prev, { level, message }])
  }

  async function run() {
    if (!input || running) return
    const files = collectAnimFiles(input)
    if (files.length === 0) {
      log('error', '선택한 폴더에 GIF/WebP 파일이 없습니다.')
      return
    }

    let sink: OutputSink
    if (outputMode === 'folder') {
      const folder = await createFolderSink()
      if (!folder) {
        log('error', '출력 폴더가 선택되지 않았습니다.')
        return
      }
      sink = folder
    } else {
      sink = createZipSink()
    }

    setRunning(true)
    setLogs([])
    setPreviews((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.url))
      return []
    })
    setProgress({ done: 0, total: files.length })

    const worker = getGifWorker()
    const usedNames = new Map<string, number>()
    let frameTotal = 0
    let skipped = 0
    const collectedPreviews: Preview[] = []

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      // 출력 하위 폴더명: 파일 stem (충돌 시 _2, _3 …)
      let folderName = stemOf(file.name)
      const seen = usedNames.get(folderName)
      if (seen) {
        usedNames.set(folderName, seen + 1)
        folderName = `${folderName}_${seen + 1}`
      } else {
        usedNames.set(folderName, 1)
      }

      if (skipExisting && (await sink.exists(folderName))) {
        skipped++
        log('skip', `${folderName} — 이미 존재하여 건너뜀`)
        setProgress({ done: i + 1, total: files.length })
        continue
      }

      try {
        const f = await file.getFile()
        const buffer = await f.arrayBuffer()
        const { frames } = await worker.cut(buffer, mimeFor(file.name))
        for (let f = 0; f < frames.length; f++) {
          const idx = String(f).padStart(3, '0')
          await sink.writeFile(`${folderName}/frame_${idx}.png`, frames[f])
        }
        frameTotal += frames.length
        log('success', `${folderName} → ${frames.length} 프레임 저장`)

        // 미리보기 (전체 최대 18장)
        if (collectedPreviews.length < 18) {
          for (let f = 0; f < frames.length && collectedPreviews.length < 18; f++) {
            collectedPreviews.push({
              url: URL.createObjectURL(frames[f]),
              label: `${folderName}/${f}`,
            })
          }
        }
      } catch (err) {
        log('error', `${file.name}: ${readErrorMessage(err)}`)
      }
      setProgress({ done: i + 1, total: files.length })
    }

    if (sink.kind === 'zip') {
      await sink.finalize(`${input.name || 'frames'}_frames`)
    }

    setStats({ files: files.length - skipped, frames: frameTotal, skipped })
    setPreviews(collectedPreviews)
    log('info', `완료 — 신규 ${files.length - skipped}건 · 건너뜀 ${skipped}건 · 총 ${frameTotal} 프레임`)
    setRunning(false)
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
      {/* 좌: 입력 & 옵션 */}
      <div className="space-y-5">
        <Panel className="p-5">
          <FolderPicker
            picked={input}
            onPick={setInput}
            disabled={running}
            accentLabel="GIF / WebP 폴더 선택"
            hint="클릭하거나 폴더를 끌어다 놓으세요"
          />
          {input && (
            <p className="mt-3 font-mono text-xs text-[var(--color-muted)]">
              분할 대상 <span className="text-[var(--color-acid)]">{animFiles.length}</span>개 파일
              감지됨
            </p>
          )}
        </Panel>

        <Panel className="space-y-4 p-5">
          <SectionLabel>출력 방식</SectionLabel>
          <div className="flex gap-2">
            <GhostButton
              active={outputMode === 'folder'}
              disabled={running || !supportsFSA}
              onClick={() => setOutputMode('folder')}
            >
              폴더에 저장
            </GhostButton>
            <GhostButton
              active={outputMode === 'zip'}
              disabled={running}
              onClick={() => setOutputMode('zip')}
            >
              ZIP 다운로드
            </GhostButton>
          </div>
          {!supportsFSA && (
            <p className="font-mono text-[11px] text-amber-400/80">
              이 브라우저는 폴더 저장을 지원하지 않습니다. ZIP으로 다운로드됩니다. (Chrome / Edge
              권장)
            </p>
          )}
          <div className="border-t border-[var(--color-line)] pt-4">
            <Toggle
              checked={skipExisting}
              onChange={setSkipExisting}
              label="이미 처리된 폴더 건너뛰기"
              hint="동일 이름의 하위 폴더가 있으면 분할을 생략합니다"
            />
          </div>
        </Panel>

        <PrimaryButton onClick={run} disabled={!input || running || animFiles.length === 0}>
          {running ? '분할 중…' : '분할 시작'}
        </PrimaryButton>
      </div>

      {/* 우: 진행 & 결과 */}
      <div className="space-y-5">
        {(running || progress.total > 0) && (
          <Panel className="p-5">
            <ProgressBar done={progress.done} total={progress.total} />
            {!running && stats.frames > 0 && (
              <div className="mt-4 grid grid-cols-3 gap-3">
                <Stat value={stats.files} label="처리 파일" />
                <Stat value={stats.frames} label="추출 프레임" />
                <Stat value={stats.skipped} label="건너뜀" />
              </div>
            )}
          </Panel>
        )}

        <Panel>
          <div className="flex items-center justify-between border-b border-[var(--color-line)] px-4 py-3">
            <SectionLabel>처리 로그</SectionLabel>
          </div>
          <LogList logs={logs} />
        </Panel>

        {previews.length > 0 && (
          <Panel className="p-5">
            <div className="mb-3">
              <SectionLabel>미리보기</SectionLabel>
            </div>
            <div className="grid grid-cols-6 gap-2">
              {previews.map((p, i) => (
                <img
                  key={i}
                  src={p.url}
                  alt={p.label}
                  className="aspect-square w-full rounded border border-[var(--color-line)] bg-[var(--color-surface-2)] object-contain"
                  style={{
                    backgroundImage:
                      'repeating-conic-gradient(#1d2026 0% 25%, #16181d 0% 50%)',
                    backgroundSize: '12px 12px',
                  }}
                />
              ))}
            </div>
          </Panel>
        )}
      </div>
    </div>
  )
}
