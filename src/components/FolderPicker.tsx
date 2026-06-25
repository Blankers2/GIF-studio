import { useRef, useState } from 'react'
import {
  buildTreeFromDrop,
  buildTreeFromFileList,
  pickInputDir,
  supportsFSA,
} from '../lib/fileSystem'
import type { VDir } from '../lib/types'
import { PickerBox, SectionLabel } from './ui'

function countFiles(dir: VDir): number {
  return dir.files.length + dir.subdirs.reduce((n, d) => n + countFiles(d), 0)
}

export function FolderPicker({
  picked,
  onPick,
  accentLabel,
  hint,
  disabled,
}: {
  picked: VDir | null
  onPick: (dir: VDir | null) => void
  accentLabel: string
  hint: string
  disabled?: boolean
}) {
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  async function handlePickClick() {
    if (disabled) return
    if (supportsFSA) {
      const dir = await pickInputDir()
      if (dir) onPick(dir)
    } else {
      inputRef.current?.click()
    }
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <SectionLabel>입력 폴더</SectionLabel>
        {picked && (
          <button
            type="button"
            onClick={() => onPick(null)}
            disabled={disabled}
            className="font-mono text-[11px] uppercase tracking-wider text-[var(--color-muted)] hover:text-[var(--color-fg)] disabled:opacity-30"
          >
            초기화
          </button>
        )}
      </div>

      <PickerBox
        selected={!!picked}
        disabled={disabled}
        dragging={dragging}
        onClick={handlePickClick}
        onDragOver={(e) => {
          e.preventDefault()
          if (!disabled) setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={async (e) => {
          e.preventDefault()
          setDragging(false)
          if (disabled) return
          const tree = await buildTreeFromDrop(e.dataTransfer.items)
          if (tree) onPick(tree)
        }}
        glyph={<FolderGlyph />}
        primary={picked ? `${picked.name}/` : accentLabel}
        secondary={
          picked
            ? `파일 ${countFiles(picked)}개${
                picked.subdirs.length > 0 ? ` · 하위 폴더 ${picked.subdirs.length}개` : ''
              }`
            : undefined
        }
        hint={picked ? '다시 선택하려면 클릭 / 드래그' : hint}
      />

      {/* 폴백: File System Access 미지원 브라우저용 */}
      <input
        ref={inputRef}
        type="file"
        // @ts-expect-error 비표준 디렉터리 선택 속성
        webkitdirectory=""
        directory=""
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onPick(buildTreeFromFileList(e.target.files))
          }
        }}
      />
    </div>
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
      <path d="M12 11v5M9.5 13.5 12 11l2.5 2.5" />
    </svg>
  )
}
