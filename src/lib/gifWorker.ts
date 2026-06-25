import GifWorker from '../workers/gif.worker.ts?worker'

export interface CutResult {
  frames: Blob[]
  durations: number[]
  width: number
  height: number
}

export interface MergeResult {
  gif: Blob
  frameCount: number
  usedSource: boolean
  width: number
  height: number
}

type Pending = {
  resolve: (value: unknown) => void
  reject: (reason: Error) => void
}

// 단일 워커를 재사용하면서 id 기반으로 요청/응답을 매칭하는 경량 RPC 클라이언트.
class GifWorkerClient {
  private worker: Worker
  private seq = 0
  private pending = new Map<number, Pending>()

  constructor() {
    this.worker = new GifWorker()
    this.worker.onmessage = (
      e: MessageEvent<
        { id: number; ok: true; result: unknown } | { id: number; ok: false; error: string }
      >,
    ) => {
      const { id } = e.data
      const p = this.pending.get(id)
      if (!p) return
      this.pending.delete(id)
      if (e.data.ok) p.resolve(e.data.result)
      else p.reject(new Error(e.data.error))
    }
  }

  private call(message: Record<string, unknown>, transfer: Transferable[]): Promise<unknown> {
    const id = ++this.seq
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.worker.postMessage({ id, ...message }, transfer)
    })
  }

  async cut(buffer: ArrayBuffer, type: string): Promise<CutResult> {
    return (await this.call({ op: 'cut', buffer, type }, [buffer])) as CutResult
  }

  async merge(
    images: ArrayBuffer[],
    sourceGif: ArrayBuffer | null,
    defaultDuration: number,
  ): Promise<MergeResult> {
    const transfer = [...images]
    if (sourceGif) transfer.push(sourceGif)
    return (await this.call(
      { op: 'merge', images, sourceGif, defaultDuration },
      transfer,
    )) as MergeResult
  }
}

let singleton: GifWorkerClient | null = null

export function getGifWorker(): GifWorkerClient {
  if (!singleton) singleton = new GifWorkerClient()
  return singleton
}
