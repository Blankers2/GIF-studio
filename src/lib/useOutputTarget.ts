import { useState } from 'react'
import { createFolderSink, createZipSink, supportsFSA, type OutputSink } from './fileSystem'

export type OutputMode = 'folder' | 'zip'

export interface OutputTarget {
  mode: OutputMode
  setMode: (m: OutputMode) => void
  /** 미리 선택해둔 출력 폴더 (폴더 모드일 때) */
  folder: { sink: OutputSink; name: string } | null
  /** 출력 폴더 선택 다이얼로그 (사용자 클릭에서 호출) */
  pickFolder: () => Promise<void>
  clearFolder: () => void
  /** 시작 가능 여부 — ZIP 모드는 항상 true, 폴더 모드는 폴더를 골랐을 때만 */
  ready: boolean
  /**
   * 실제 처리에 쓸 싱크를 반환한다.
   * - 폴더 모드: 미리 선택한 폴더 싱크를 재사용 (매번 선택할 필요 없음)
   * - ZIP 모드: 매 실행마다 새 싱크 생성 (이전 파일 누적 방지)
   */
  resolveSink: () => OutputSink | null
}

export function useOutputTarget(): OutputTarget {
  const [mode, setMode] = useState<OutputMode>(supportsFSA ? 'folder' : 'zip')
  const [folder, setFolder] = useState<{ sink: OutputSink; name: string } | null>(null)

  async function pickFolder() {
    const sink = await createFolderSink()
    if (sink) setFolder({ sink, name: sink.name })
  }

  return {
    mode,
    setMode,
    folder,
    pickFolder,
    clearFolder: () => setFolder(null),
    ready: mode === 'zip' || folder !== null,
    resolveSink: () => (mode === 'zip' ? createZipSink() : (folder?.sink ?? null)),
  }
}
