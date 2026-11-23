import { HEIGHT, MIN_Y, SIZE } from '../world/grid'

const LOCAL_CLIP = 174
const CLIP_STEP = 128

/** With the eye centered in its chunk, fade before the frustum can leave the loaded square. */
export function previewRange(radius: number, aspect: number, fov: number, fog = 0) {
  const vertical = Math.tan(fov * Math.PI / 360)
  const limit = ((radius + .5) * SIZE - 1) / Math.hypot(1, vertical, vertical * aspect)
  const { near, far } = weatherRange(limit * .58, limit, fog)
  return { near, far, localNear: near, localFar: far, clip: LOCAL_CLIP }
}

export function weatherRange(near: number, far: number, fog: number) {
  if (fog <= 0) return { near, far }
  const density = Math.min(1, fog)
  const limit = 104 + 1100 * (1 - density) ** 2 / density
  return { near: Math.min(near * (1 - density * .67), limit * (.49 - density * .32)), far: Math.min(far, limit) }
}

/** Fit a clear-weather view to the full island diagonal, including tall builds and deep valleys. */
export function viewRange(detailNear: number, detailFar: number, weatherFog: number, waterDepth?: number, islandWidth?: number,
  verticalDrop = 0, islandDepth = islandWidth) {
  const submerged = waterDepth !== undefined
  const surfaceClarity = submerged ? Math.max(0, 1 - waterDepth / 12) * (1 - weatherFog) : 0
  const local = weatherRange(detailNear, detailFar, weatherFog)
  const localNear = submerged ? 3 + 7 * surfaceClarity : local.near
  const localFar = submerged ? Math.min(detailFar - 10, 23 + 21 * surfaceClarity) : local.far
  if (submerged || islandWidth === undefined) {
    const { near, far } = submerged ? { near: localNear, far: localFar } :
      weatherRange(Math.hypot(detailNear, verticalDrop), Math.hypot(detailFar, verticalDrop), weatherFog)
    return { near, far, localNear, localFar, clip: submerged ? LOCAL_CLIP : Math.max(LOCAL_CLIP, Math.ceil((far + SIZE) / CLIP_STEP) * CLIP_STEP) }
  }

  const diagonal = Math.hypot(islandWidth, islandDepth ?? islandWidth, HEIGHT - MIN_Y)
  const clear = (1 - weatherFog) ** 2
  const panoramaNear = Math.hypot(Math.max(detailNear, diagonal * .2), verticalDrop)
  const panoramaFar = Math.hypot(diagonal * 1.8 + 256, verticalDrop)
  const { near, far } = weatherRange(detailNear + (panoramaNear - detailNear) * clear,
    detailFar + (panoramaFar - detailFar) * clear, weatherFog)
  const clip = Math.max(LOCAL_CLIP, Math.ceil((far + SIZE) / CLIP_STEP) * CLIP_STEP)
  return { near, far, localNear, localFar, clip }
}
