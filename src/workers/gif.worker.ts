/// <reference lib="webworker" />
import { GIFEncoder, quantize, applyPalette } from 'gifenc'

// ---- 메시지 프로토콜 -------------------------------------------------------
type CutRequest = {
  id: number
  op: 'cut'
  buffer: ArrayBuffer
  type: string
}

type MergeRequest = {
  id: number
  op: 'merge'
  images: ArrayBuffer[]
  sourceGif: ArrayBuffer | null
  defaultDuration: number
}

type Request = CutRequest | MergeRequest

type Response =
  | { id: number; ok: true; result: unknown }
  | { id: number; ok: false; error: string }

// ---- GIF/WebP → PNG 프레임 분리 -------------------------------------------
async function cut(buffer: ArrayBuffer, type: string) {
  const decoder = new ImageDecoder({ data: buffer, type })
  await decoder.tracks.ready
  await decoder.completed // frameCount 가 확정될 때까지 대기

  const track = decoder.tracks.selectedTrack
  const count = track ? track.frameCount : 1

  const frames: Blob[] = []
  const durations: number[] = []
  let canvas: OffscreenCanvas | null = null
  let ctx: OffscreenCanvasRenderingContext2D | null = null

  for (let i = 0; i < count; i++) {
    const { image } = await decoder.decode({ frameIndex: i })
    if (!canvas) {
      canvas = new OffscreenCanvas(image.displayWidth, image.displayHeight)
      ctx = canvas.getContext('2d')!
    }
    // ImageDecoder.decode 는 합성이 완료된 완전한 프레임을 돌려준다.
    ctx!.clearRect(0, 0, canvas.width, canvas.height)
    ctx!.drawImage(image, 0, 0)
    durations.push(image.duration ? Math.round(image.duration / 1000) : 0)
    image.close()
    frames.push(await canvas.convertToBlob({ type: 'image/png' }))
  }
  decoder.close()

  return {
    frames,
    durations,
    width: canvas ? canvas.width : 0,
    height: canvas ? canvas.height : 0,
  }
}

// ---- 원본 GIF 의 프레임별 duration 추출 ------------------------------------
async function readDurations(buffer: ArrayBuffer): Promise<number[]> {
  const decoder = new ImageDecoder({ data: buffer, type: 'image/gif' })
  await decoder.tracks.ready
  await decoder.completed
  const count = decoder.tracks.selectedTrack?.frameCount ?? 0
  const out: number[] = []
  for (let i = 0; i < count; i++) {
    const { image } = await decoder.decode({ frameIndex: i })
    out.push(image.duration ? Math.round(image.duration / 1000) : 0)
    image.close()
  }
  decoder.close()
  return out
}

// ---- 이미지 시퀀스 → GIF 병합 ---------------------------------------------
async function merge(
  images: ArrayBuffer[],
  sourceGif: ArrayBuffer | null,
  defaultDuration: number,
) {
  // 1) 원본 GIF 속도 읽기 (있으면)
  let durations: number[] | null = null
  if (sourceGif) {
    try {
      durations = await readDurations(sourceGif)
    } catch {
      durations = null
    }
  }

  // 2) 각 이미지를 첫 프레임 크기 기준 RGBA 픽셀로 디코딩
  const frameDatas: ImageData[] = []
  let w = 0
  let h = 0
  let canvas: OffscreenCanvas | null = null
  let ctx: OffscreenCanvasRenderingContext2D | null = null

  for (const buf of images) {
    const bmp = await createImageBitmap(new Blob([buf]))
    if (!canvas) {
      w = bmp.width
      h = bmp.height
      canvas = new OffscreenCanvas(w, h)
      ctx = canvas.getContext('2d', { willReadFrequently: true })!
    }
    ctx!.clearRect(0, 0, w, h)
    ctx!.drawImage(bmp, 0, 0, w, h)
    frameDatas.push(ctx!.getImageData(0, 0, w, h))
    bmp.close()
  }

  // 3) duration 보정 (원본 스크립트의 패딩/트리밍 로직)
  let durs: number[]
  if (durations && durations.length > 0) {
    durs = durations.slice()
    if (durs.length < frameDatas.length) {
      const last = durs[durs.length - 1] || defaultDuration
      while (durs.length < frameDatas.length) durs.push(last)
    } else if (durs.length > frameDatas.length) {
      durs = durs.slice(0, frameDatas.length)
    }
  } else {
    durs = new Array(frameDatas.length).fill(defaultDuration)
  }

  // 4) GIF 인코딩 (loop=0 무한반복, disposal=2)
  const gif = GIFEncoder()
  for (let i = 0; i < frameDatas.length; i++) {
    const { data, width, height } = frameDatas[i]
    const palette = quantize(data, 256, { format: 'rgba4444' })
    const index = applyPalette(data, palette, 'rgba4444')
    gif.writeFrame(index, width, height, {
      palette,
      delay: durs[i],
      transparent: true,
      dispose: 2,
      repeat: i === 0 ? 0 : undefined,
    })
  }
  gif.finish()

  // gif.bytes() 의 백킹 버퍼 타입(ArrayBufferLike)을 일반 ArrayBuffer 로 정규화
  const raw = gif.bytes()
  const bytes = new Uint8Array(raw.length)
  bytes.set(raw)
  const blob = new Blob([bytes], { type: 'image/gif' })
  return {
    gif: blob,
    frameCount: frameDatas.length,
    usedSource: !!(durations && durations.length > 0),
    width: w,
    height: h,
  }
}

// ---- 디스패치 --------------------------------------------------------------
self.onmessage = async (e: MessageEvent<Request>) => {
  const req = e.data
  try {
    let result: unknown
    if (req.op === 'cut') {
      result = await cut(req.buffer, req.type)
    } else {
      result = await merge(req.images, req.sourceGif, req.defaultDuration)
    }
    ;(self as DedicatedWorkerGlobalScope).postMessage({
      id: req.id,
      ok: true,
      result,
    } satisfies Response)
  } catch (err) {
    ;(self as DedicatedWorkerGlobalScope).postMessage({
      id: req.id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    } satisfies Response)
  }
}
