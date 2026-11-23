import type { PrefabBuilder } from '../prefab-builder'

interface ArchOptions {
  halfWidth: number
  height: number
  material?: number
}

/** Trace a stepped arch with an open passage beneath it. */
export function arch(p: PrefabBuilder, { halfWidth, height, material = p.palette.stone }: ArchOptions) {
  const h = Math.max(2, height)
  const riseAt = (x: number) => Math.floor((1 - (x / halfWidth) ** 2) * (h - 1))
  for (let x = -halfWidth; x <= halfWidth; x++) {
    const rise = riseAt(x)
    const low = Math.abs(x) === halfWidth ? 1 : h + Math.min(rise - 2, riseAt(Math.abs(x) + 1))
    p.box(x, low, 0, x, h + rise, 0, material)
  }
  p.post(-halfWidth, 1, 0, material)
  p.post(halfWidth, 1, 0, material)
  p.cell(0, 2 * h - 1, 0, p.palette.trim)
}
