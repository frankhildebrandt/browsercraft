import type { PrefabBuilder } from '../prefab-builder'

export interface RoofOptions {
  halfWidth: number
  halfLength: number
  slope: number
  surface?: number
  gable?: number
}

/** Add a gabled roof, centered on the bottom of its eaves. */
export function roof(p: PrefabBuilder, { halfWidth: w, halfLength: l, slope, surface = p.palette.trim,
  gable = p.palette.wood }: RoofOptions) {
  const riseAt = (x: number) => Math.floor((w + 1 - x) * slope)
  for (let x = -w - 1; x <= w + 1; x++) {
    const rise = riseAt(Math.abs(x))
    const bottom = Math.max(0, riseAt(Math.abs(x) + 1))
    p.box(x, bottom, -l - 1, x, rise, l + 1, surface)
    if (Math.abs(x) <= w && bottom > 0) {
      for (const z of [-l, l]) p.box(x, 0, z, x, bottom - 1, z, gable)
    }
  }
}
