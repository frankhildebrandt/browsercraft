import type { PrefabBuilder } from '../prefab-builder'

/** Space piers evenly along the entire wall, keeping both corners intact on odd spans. */
function pierDistance(position: number, span: number) {
  const spacing = span / Math.max(1, Math.round(span / 4))
  const pier = Math.round(position / spacing)
  return Math.abs(position - Math.round(pier * spacing))
}

/** Recess the downhill face between full-height piers. Keep the ledge, cap and inner masonry solid. */
export function hillsideFooting(p: PrefabBuilder, w: number, l: number, stone: number, front = l) {
  for (let x = -w; x <= w; x++) for (let z = -l; z <= front; z++) {
    const distance = Math.abs(x) === w ? pierDistance(z + l, l + front)
      : z === -l || z === front ? pierDistance(x + w, 2 * w) : 0
    const depth = distance ? -p.ground(x, z) : 0
    if (depth < 6) {
      p.post(x, -1, z, stone)
      continue
    }
    p.post(x, 1 - depth, z, stone)
    p.box(x, distance === 1 ? -2 : -1, z, x, -1, z, stone)
  }
}
