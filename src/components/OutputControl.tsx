import { supportsFSA } from '../lib/fileSystem'
import type { OutputTarget } from '../lib/useOutputTarget'
import { PickerBox, SectionLabel } from './ui'

export function OutputControl({
  target,
  disabled,
}: {
  target: OutputTarget
  disabled?: boolean
}) {
  const { mode, setMode, folder, pickFolder, clearFolder } = target

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <SectionLabel>출력 폴더</SectionLabel>
        <div className="flex items-center gap-2">
          {mode === 'folder' && folder && (
            <button
              type="button"
              onClick={clearFolder}
              disabled={disabled}
              className="font-mono text-[11px] uppercase tracking-wider text-[var(--color-muted)] hover:text-[var(--color-fg)] disabled:opacity-30"
            >
              초기화
            </button>
          )}
          <div className="flex gap-1">
            <ModeChip
              label="폴더"
              active={mode === 'folder'}
              disabled={disabled || !supportsFSA}
              onClick={() => setMode('folder')}
            />
            <ModeChip
              label="ZIP"
              active={mode === 'zip'}
              disabled={disabled}
              onClick={() => setMode('zip')}
            />
          </div>
        </div>
      </div>

      {mode === 'folder' ? (
        <PickerBox
          selected={!!folder}
          disabled={disabled}
          onClick={pickFolder}
          glyph={<FolderGlyph />}
          primary={folder ? `${folder.name}/` : '출력 폴더 선택'}
          hint={folder ? '변경하려면 클릭' : '저장할 폴더를 한 번만 지정하세요'}
        />
      ) : (
        <PickerBox
          selected
          disabled={disabled}
          glyph={<DownloadGlyph />}
          primary="ZIP 다운로드"
          hint="처리가 끝나면 ZIP 파일로 저장됩니다"
        />
      )}

      {!supportsFSA && (
        <p className="mt-2 font-mono text-[11px] text-amber-400/80">
          이 브라우저는 폴더 저장을 지원하지 않습니다. ZIP으로 다운로드됩니다. (Chrome / Edge 권장)
        </p>
      )}
    </div>
  )
}

function ModeChip({
  label,
  active,
  disabled,
  onClick,
}: {
  label: string
  active: boolean
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      disabled={disabled}
      className={`rounded-md border px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider transition disabled:cursor-not-allowed disabled:opacity-30 ${
        active
          ? 'border-[var(--color-acid)] text-[var(--color-acid)]'
          : 'border-[var(--color-line)] text-[var(--color-muted)] hover:border-[var(--color-muted)]'
      }`}
    >
      {label}
    </button>
  )
}

function FolderGlyph() {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 24 24"
      fill="none"
      stroke="var(--color-muted)"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M9 13.5 12 16l3-2.5M12 16V9" />
    </svg>
  )
}

function DownloadGlyph() {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 24 24"
      fill="none"
      stroke="var(--color-acid)"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3v12M8 11l4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
    </svg>
  )
}
