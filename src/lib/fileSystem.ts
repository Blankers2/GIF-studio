import { zipSync, type Zippable } from 'fflate'
import type { VDir, VFile } from './types'

export const supportsFSA = typeof window.showDirectoryPicker === 'function'

// ---- 입력 폴더 읽기 --------------------------------------------------------

async function readDirHandle(handle: FileSystemDirectoryHandle, relBase = ''): Promise<VDir> {
  const dir: VDir = { name: handle.name, files: [], subdirs: [] }
  for await (const entry of handle.values()) {
    if (entry.kind === 'file') {
      const fileHandle = entry as FileSystemFileHandle
      dir.files.push({
        name: entry.name,
        relPath: relBase ? `${relBase}/${entry.name}` : entry.name,
        // 지연 로딩: 실제 처리 시점에만 디스크에서 읽는다
        getFile: () => fileHandle.getFile(),
      })
    } else {
      const childBase = relBase ? `${relBase}/${entry.name}` : entry.name
      dir.subdirs.push(await readDirHandle(entry as FileSystemDirectoryHandle, childBase))
    }
  }
  sortDir(dir)
  return dir
}

/** File System Access API 로 입력 폴더를 선택해 트리로 읽는다. 취소 시 null. */
export async function pickInputDir(): Promise<VDir | null> {
  if (!supportsFSA) return null
  try {
    const handle = await window.showDirectoryPicker!({ id: 'gif-input', mode: 'read' })
    return await readDirHandle(handle)
  } catch {
    return null // 사용자가 취소
  }
}

/** 폴백: <input webkitdirectory> 의 FileList 를 트리로 변환한다. */
export function buildTreeFromFileList(files: FileList | File[]): VDir | null {
  const list = Array.from(files)
  if (list.length === 0) return null

  const rootName = relPathOf(list[0]).split('/')[0] || 'input'
  const root: VDir = { name: rootName, files: [], subdirs: [] }

  for (const file of list) {
    const parts = relPathOf(file).split('/')
    // parts[0] 은 루트명 → 그 이후 경로만 사용
    const inner = parts.slice(1)
    const fileName = inner.pop() || file.name
    let cur = root
    for (const seg of inner) {
      let next = cur.subdirs.find((d) => d.name === seg)
      if (!next) {
        next = { name: seg, files: [], subdirs: [] }
        cur.subdirs.push(next)
      }
      cur = next
    }
    cur.files.push({
      name: fileName,
      relPath: inner.length ? `${inner.join('/')}/${fileName}` : fileName,
      getFile: () => Promise.resolve(file),
    })
  }
  sortDir(root)
  return root
}

// ---- 드래그앤드롭으로 떨어진 폴더 읽기 (webkitGetAsEntry) -----------------

interface FsEntry {
  isFile: boolean
  isDirectory: boolean
  name: string
  file?: (cb: (f: File) => void, err: (e: unknown) => void) => void
  createReader?: () => {
    readEntries: (cb: (entries: FsEntry[]) => void, err: (e: unknown) => void) => void
  }
}

function entryToFile(entry: FsEntry): Promise<File> {
  return new Promise((resolve, reject) => entry.file!(resolve, reject))
}

function readEntries(reader: ReturnType<NonNullable<FsEntry['createReader']>>): Promise<FsEntry[]> {
  return new Promise((resolve, reject) => reader.readEntries(resolve, reject))
}

async function readFsEntry(entry: FsEntry, base: string): Promise<VDir> {
  const dir: VDir = { name: entry.name, files: [], subdirs: [] }
  const reader = entry.createReader!()
  // readEntries 는 한 번에 일부만 반환하므로 빌 때까지 반복
  let batch = await readEntries(reader)
  while (batch.length > 0) {
    for (const child of batch) {
      const childBase = base ? `${base}/${child.name}` : child.name
      if (child.isFile) {
        dir.files.push({ name: child.name, relPath: childBase, getFile: () => entryToFile(child) })
      } else if (child.isDirectory) {
        dir.subdirs.push(await readFsEntry(child, childBase))
      }
    }
    batch = await readEntries(reader)
  }
  sortDir(dir)
  return dir
}

/** 드롭된 항목들에서 폴더 트리를 구성한다. 폴더 외 단일 파일들이면 가상 루트로 묶는다. */
export async function buildTreeFromDrop(items: DataTransferItemList): Promise<VDir | null> {
  const entries: FsEntry[] = []
  for (let i = 0; i < items.length; i++) {
    const entry = (items[i] as DataTransferItem & {
      webkitGetAsEntry?: () => FsEntry | null
    }).webkitGetAsEntry?.()
    if (entry) entries.push(entry)
  }
  if (entries.length === 0) return null

  // 폴더 하나를 드롭한 경우: 그 폴더를 루트로
  if (entries.length === 1 && entries[0].isDirectory) {
    return await readFsEntry(entries[0], '')
  }

  // 여러 항목/파일을 드롭한 경우: 가상 루트로 묶음
  const root: VDir = { name: 'dropped', files: [], subdirs: [] }
  for (const entry of entries) {
    if (entry.isDirectory) {
      root.subdirs.push(await readFsEntry(entry, entry.name))
    } else if (entry.isFile) {
      root.files.push({ name: entry.name, relPath: entry.name, getFile: () => entryToFile(entry) })
    }
  }
  sortDir(root)
  return root
}

function relPathOf(file: File): string {
  return (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name
}

function sortDir(dir: VDir) {
  dir.files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
  dir.subdirs.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
  dir.subdirs.forEach(sortDir)
}

// ---- 출력 (폴더 직접 저장 / ZIP 다운로드) ----------------------------------

export interface OutputSink {
  readonly kind: 'folder' | 'zip'
  /** 폴더 싱크는 선택한 폴더명, ZIP 싱크는 'ZIP' */
  readonly name: string
  /** path 는 '/' 로 하위 폴더를 구분한다. (예: "GIF_A/frame_000.png") */
  writeFile(path: string, blob: Blob): Promise<void>
  /** 스킵 판단용. 폴더가 비어있지 않은지 / 파일이 존재하는지. */
  exists(path: string): Promise<boolean>
  /** ZIP 싱크에서 다운로드를 트리거한다. 폴더 싱크는 no-op. */
  finalize(label: string): Promise<void>
}

/** File System Access API 로 출력 폴더를 선택한다. 미지원/취소 시 null. */
export async function createFolderSink(): Promise<OutputSink | null> {
  if (!supportsFSA) return null
  let root: FileSystemDirectoryHandle
  try {
    root = await window.showDirectoryPicker!({ id: 'gif-output', mode: 'readwrite' })
  } catch {
    return null
  }

  async function resolveDir(parts: string[], create: boolean) {
    let dir = root
    for (const part of parts) dir = await dir.getDirectoryHandle(part, { create })
    return dir
  }

  return {
    kind: 'folder',
    name: root.name,
    async writeFile(path, blob) {
      const parts = path.split('/')
      const fileName = parts.pop()!
      const dir = await resolveDir(parts, true)
      const fh = await dir.getFileHandle(fileName, { create: true })
      const w = await fh.createWritable()
      await w.write(blob)
      await w.close()
    },
    async exists(path) {
      const parts = path.split('/')
      const last = parts.pop()!
      try {
        const dir = await resolveDir(parts, false)
        // 디렉터리 존재(비어있지 않음) 확인
        try {
          const sub = await dir.getDirectoryHandle(last)
          for await (const _ of sub.values()) {
            void _
            return true
          }
          return false
        } catch {
          // 파일 존재 확인
          await dir.getFileHandle(last)
          return true
        }
      } catch {
        return false
      }
    },
    async finalize() {
      /* 폴더 싱크는 즉시 기록되므로 별도 작업 없음 */
    },
  }
}

/** ZIP 다운로드 싱크 (모든 브라우저에서 동작하는 폴백). */
export function createZipSink(): OutputSink {
  const files: Zippable = {}
  return {
    kind: 'zip',
    name: 'ZIP',
    async writeFile(path, blob) {
      files[path] = new Uint8Array(await blob.arrayBuffer())
    },
    async exists() {
      return false // ZIP 은 항상 새로 만들므로 스킵하지 않음
    },
    async finalize(label) {
      const zipped = zipSync(files, { level: 6 })
      const out = new Uint8Array(zipped.byteLength)
      out.set(zipped)
      downloadBlob(new Blob([out], { type: 'application/zip' }), `${label}.zip`)
    },
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// VFile 헬퍼 재노출 (배럴 편의)
export type { VFile }
