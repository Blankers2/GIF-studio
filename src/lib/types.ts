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
  file: File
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
