import { supportsFSA } from '../lib/fileSystem'
import type { OutputTarget } from '../lib/useOutputTarget'
import { GhostButton, SectionLabel } from './ui'

export function OutputControl({
  target,
  disabled,
}: {
  target: OutputTarget
  disabled?: boolean
}) {
  const { mode, setMode, folder, pickFolder, clearFolder } = target

  return (
    <div className="space-y-3">
      <SectionLabel>출력 방식</SectionLabel>
      <div className="flex gap-2">
        <GhostButton
          active={mode === 'folder'}
          disabled={disabled || !supportsFSA}
          onClick={() => setMode('folder')}
        >
          폴더에 저장
        </GhostButton>
        <GhostButton active={mode === 'zip'} disabled={disabled} onClick={() => setMode('zip')}>
          ZIP 다운로드
        </GhostButton>
      </div>

      {mode === 'folder' &&
        (folder ? (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--color-acid)]/40 bg-[var(--color-surface-2)] px-3 py-2.5">
            <span className="flex min-w-0 items-center gap-2">
              <FolderDot />
              <span className="truncate font-mono text-sm text-[var(--color-acid)]">
                {folder.name}/
              </span>
            </span>
            <button
              type="button"
              onClick={clearFolder}
              disabled={disabled}
              className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-[var(--color-muted)] hover:text-[var(--color-fg)] disabled:opacity-30"
            >
              변경
            </button>
          </div>
        ) : (
          <GhostButton onClick={pickFolder} disabled={disabled}>
            출력 폴더 선택…
          </GhostButton>
        ))}

      {mode === 'folder' && !folder && (
        <p className="font-mono text-[11px] text-[var(--color-muted)]">
          저장할 폴더를 미리 한 번 선택해두면 됩니다.
        </p>
      )}

      {!supportsFSA && (
        <p className="font-mono text-[11px] text-amber-400/80">
          이 브라우저는 폴더 저장을 지원하지 않습니다. ZIP으로 다운로드됩니다. (Chrome / Edge 권장)
        </p>
      )}
    </div>
  )
}

function FolderDot() {
  return <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--color-acid)]" />
}
