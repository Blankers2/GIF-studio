// 최신 브라우저 API(WebCodecs ImageDecoder, File System Access)에 대한 최소 타입 선언.
// 표준 lib.dom 에 아직 일부가 누락되어 있어 보강한다.

interface ImageDecoderInit {
  type: string
  data: BufferSource | ReadableStream
  premultiplyAlpha?: 'none' | 'premultiply' | 'default'
  colorSpaceConversion?: 'none' | 'default'
}

interface ImageDecodeOptions {
  frameIndex?: number
  completeFramesOnly?: boolean
}

interface ImageDecodeResult {
  image: VideoFrame
  complete: boolean
}

interface ImageTrack {
  readonly frameCount: number
  readonly repetitionCount: number
  readonly animated: boolean
  selected: boolean
}

interface ImageTrackList {
  readonly ready: Promise<void>
  readonly length: number
  readonly selectedIndex: number
  readonly selectedTrack: ImageTrack | null
}

declare class ImageDecoder {
  constructor(init: ImageDecoderInit)
  readonly complete: boolean
  readonly completed: Promise<void>
  readonly tracks: ImageTrackList
  decode(options?: ImageDecodeOptions): Promise<ImageDecodeResult>
  reset(): void
  close(): void
  static isTypeSupported(type: string): Promise<boolean>
}

declare module 'gifenc' {
  export interface WriteFrameOptions {
    palette?: number[][]
    delay?: number
    transparent?: boolean
    transparentIndex?: number
    dispose?: number
    repeat?: number
    first?: boolean
  }
  export interface GIFEncoderInstance {
    writeFrame(
      index: Uint8Array | number[],
      width: number,
      height: number,
      options?: WriteFrameOptions,
    ): void
    finish(): void
    bytes(): Uint8Array
    reset(): void
  }
  export function GIFEncoder(): GIFEncoderInstance
  export function quantize(
    rgba: Uint8Array | Uint8ClampedArray,
    maxColors: number,
    options?: { format?: 'rgb565' | 'rgb444' | 'rgba4444'; oneBitAlpha?: boolean | number },
  ): number[][]
  export function applyPalette(
    rgba: Uint8Array | Uint8ClampedArray,
    palette: number[][],
    format?: 'rgb565' | 'rgb444' | 'rgba4444',
  ): Uint8Array
}

interface Window {
  showDirectoryPicker?: (options?: {
    id?: string
    mode?: 'read' | 'readwrite'
    startIn?: string | FileSystemHandle
  }) => Promise<FileSystemDirectoryHandle>
}

interface FileSystemDirectoryHandle {
  values(): AsyncIterableIterator<FileSystemHandle>
  getDirectoryHandle(
    name: string,
    options?: { create?: boolean },
  ): Promise<FileSystemDirectoryHandle>
  getFileHandle(
    name: string,
    options?: { create?: boolean },
  ): Promise<FileSystemFileHandle>
}
