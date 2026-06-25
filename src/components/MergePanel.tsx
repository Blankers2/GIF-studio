import { useState } from 'react'
import { getGifWorker } from '../lib/gifWorker'
import { createFolderSink, createZipSink, supportsFSA, type OutputSink } from '../lib/fileSystem'
import { IMAGE_EXTS, extOf, readErrorMessage, type LogEntry, type VDir } from '../lib/types'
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

const DEFAULT_DURATION = 33

type Preview = { url: string; label: string }

export function MergePanel() {
  const [input, setInput] = useState<VDir | null>(null)
  const [skipExisting, setSkipExisting] = useState(true)
  const [outputMode, setOutputMode] = useState<'folder' | 'zip'>(supportsFSA ? 'folder' : 'zip')
  const [running, setRunning] = useState(false)
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [stats, setStats] = useState({ created: 0, skipped: 0 })
  const [previews, setPreviews] = useState<Preview[]>([])

  // 하위 폴더가 있으면 폴더별로, 없으면 선택한 폴더 자체를 한 그룹으로 처리
  const groups: VDir[] = input ? (input.subdirs.length > 0 ? input.subdirs : [input]) : []

  function log(level: LogEntry['level'], message: string) {
    setLogs((prev) => [...prev, { level, message }])
  }

  async function run() {
    if (!input || running) return
    const targetGroups = input.subdirs.length > 0 ? input.subdirs : [input]
    if (targetGroups.length === 0) {
      log('error', '처리할 폴더가 없습니다.')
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
    setProgress({ done: 0, total: targetGroups.length })

    const worker = getGifWorker()
    let created = 0
    let skipped = 0
    const collectedPreviews: Preview[] = []

    for (let i = 0; i < targetGroups.length; i++) {
      const group = targetGroups[i]
      const outName = `${group.name}.gif`

      const frameFiles = group.files.filter((f) => IMAGE_EXTS.includes(extOf(f.name)))
      const sourceGifFile = group.files.find((f) => extOf(f.name) === '.gif')

      if (skipExisting && (await sink.exists(outName))) {
        skipped++
        log('skip', `${outName} — 이미 존재하여 건너뜀`)
        setProgress({ done: i + 1, total: targetGroups.length })
        continue
      }

      if (frameFiles.length === 0) {
        skipped++
        log('skip', `${group.name} — 이미지 없음`)
        setProgress({ done: i + 1, total: targetGroups.length })
        continue
      }

      try {
        const images = await Promise.all(
          frameFiles.map((f) => f.getFile().then((g) => g.arrayBuffer())),
        )
        const sourceGif = sourceGifFile
          ? await sourceGifFile.getFile().then((g) => g.arrayBuffer())
          : null
        const result = await worker.merge(images, sourceGif, DEFAULT_DURATION)
        await sink.writeFile(outName, result.gif)
        created++
        log(
          'success',
          `${outName} ← ${result.frameCount} 프레임` +
            (result.usedSource ? ' (원본 속도 적용)' : ''),
        )
        if (collectedPreviews.length < 12) {
          collectedPreviews.push({ url: URL.createObjectURL(result.gif), label: outName })
        }
      } catch (err) {
        log('error', `${group.name}: ${readErrorMessage(err)}`)
      }
      setProgress({ done: i + 1, total: targetGroups.length })
    }

    if (sink.kind === 'zip') {
      await sink.finalize(`${input.name || 'merged'}_gif`)
    }

    setStats({ created, skipped })
    setPreviews(collectedPreviews)
    log('info', `완료 — 생성 ${created}건 · 건너뜀 ${skipped}건`)
    setRunning(false)
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
      <div className="space-y-5">
        <Panel className="p-5">
          <FolderPicker
            picked={input}
            onPick={setInput}
            disabled={running}
            accentLabel="이미지 폴더 선택"
            hint="하위 폴더마다 GIF 1개가 생성됩니다"
          />
          {input && (
            <p className="mt-3 font-mono text-xs text-[var(--color-muted)]">
              생성 예정 GIF <span className="text-[var(--color-acid)]">{groups.length}</span>개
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
          <div className="space-y-3 border-t border-[var(--color-line)] pt-4">
            <Toggle
              checked={skipExisting}
              onChange={setSkipExisting}
              label="이미 존재하는 GIF 건너뛰기"
              hint="같은 이름의 .gif 가 있으면 생성을 생략합니다"
            />
            <p className="font-mono text-[11px] leading-relaxed text-[var(--color-muted)]">
              폴더 안에 원본 .gif 가 있으면 그 프레임 속도(duration)를 그대로 적용합니다. 없으면
              {' '}
              {DEFAULT_DURATION}ms 기본값을 사용합니다. (무한 반복)
            </p>
          </div>
        </Panel>

        <PrimaryButton onClick={run} disabled={!input || running || groups.length === 0}>
          {running ? '병합 중…' : '병합 시작'}
        </PrimaryButton>
      </div>

      <div className="space-y-5">
        {(running || progress.total > 0) && (
          <Panel className="p-5">
            <ProgressBar done={progress.done} total={progress.total} />
            {!running && (stats.created > 0 || stats.skipped > 0) && (
              <div className="mt-4 grid grid-cols-2 gap-3">
                <Stat value={stats.created} label="생성된 GIF" />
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
              <SectionLabel>생성 결과</SectionLabel>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {previews.map((p, i) => (
                <figure key={i} className="space-y-1">
                  <img
                    src={p.url}
                    alt={p.label}
                    className="aspect-square w-full rounded border border-[var(--color-line)] object-contain"
                    style={{
                      backgroundImage:
                        'repeating-conic-gradient(#1d2026 0% 25%, #16181d 0% 50%)',
                      backgroundSize: '12px 12px',
                    }}
                  />
                  <figcaption className="truncate font-mono text-[10px] text-[var(--color-muted)]">
                    {p.label}
                  </figcaption>
                </figure>
              ))}
            </div>
          </Panel>
        )}
      </div>
    </div>
  )
}
