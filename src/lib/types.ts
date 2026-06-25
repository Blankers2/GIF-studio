export type LogLevel = 'success' | 'skip' | 'error' | 'info'

export interface LogEntry {
  level: LogLevel
  message: string
}

// 입력 폴더 트리를 FSA / 폴백 input 양쪽에서 동일하게 표현하는 정규화 모델
export interface VFile {
  name: string
  /** 입력 루트 기준 상대 경로 (예: "GIF_A/01.png") */
  relPath: string
  /**
   * 실제 File 객체는 처리 시점에 지연 로딩한다.
   * (폴더 선택 시 모든 파일을 미리 읽으면 OneDrive 등에서 매우 느려짐)
   */
  getFile: () => Promise<File>
}

/** 파일 읽기 실패를 사용자 친화적인 한국어 안내로 변환한다. */
export function readErrorMessage(err: unknown): string {
  if (err instanceof DOMException) {
    const m = err.message || ''
    if (
      err.name === 'NotReadableError' ||
      err.name === 'NotFoundError' ||
      m.includes('cached in an interface object') ||
      m.includes('had changed since it was read')
    ) {
      return '파일을 읽을 수 없습니다. 이미지가 변경·이동되었거나 동기화 중일 수 있어요. 이미지를 다시 확인해 주세요.'
    }
  }
  return err instanceof Error ? err.message : String(err)
}

export interface VDir {
  name: string
  files: VFile[]
  subdirs: VDir[]
}

export const ANIM_EXTS = ['.gif', '.webp']
export const IMAGE_EXTS = ['.png', '.jpg', '.jpeg', '.webp']

export function extOf(name: string): string {
  const i = name.lastIndexOf('.')
  return i < 0 ? '' : name.slice(i).toLowerCase()
}

export function stemOf(name: string): string {
  const i = name.lastIndexOf('.')
  return i < 0 ? name : name.slice(0, i)
}
