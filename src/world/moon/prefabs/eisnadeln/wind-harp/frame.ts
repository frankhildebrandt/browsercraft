import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { limbs, type Limb } from './plan'

export interface Finish { readonly body: number; readonly edge: number }

const SAMPLES = 120

/** The cells one limb covers in the plane of the harp, each with its half-depth and its place in the section. */
function silhouette(limb: Limb) {
  const cells = new Map<string, { x: number; y: number; deep: number; rim: boolean }>()
  for (let i = 0; i <= SAMPLES; i++) {
    const { x, y, thick, deep } = limb(i / SAMPLES)
    for (let cx = Math.ceil(x - thick); cx <= x + thick; cx++) for (let cy = Math.ceil(y - thick); cy <= y + thick; cy++) {
      const reach = Math.hypot(cx - x, cy - y), key = `${cx},${cy}`
      if (reach > thick || cy < 1) continue
      const rim = reach > thick - 1 && (cells.get(key)?.rim ?? true)
      cells.set(key, { x: cx, y: cy, deep: Math.round(deep), rim })
    }
  }
  return cells.values()
}

/** Carve all limbs with a raised spine and edges set back by one block. */
export function frame(p: PrefabBuilder, { body, edge }: Finish) {
  for (const limb of limbs) for (const { x, y, deep, rim } of silhouette(limb)) {
    const half = rim ? Math.max(0, deep - 1) : deep
    p.box(x, y, -half, x, y, half, rim ? edge : body)
  }
}
