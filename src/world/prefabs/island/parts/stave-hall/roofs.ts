import type { PrefabBuilder } from '../../prefab-builder'

export interface Shingles {
  readonly shell: number
  readonly pitch: number
  readonly ridge: number
}

/**
 * A 45-degree saddle roof whose ridge runs along local Z. Each course is a wedge on a full shell block and the
 * eaves sit at `y` on the outermost columns. Returns the ridge height.
 */
export function saddleAlongZ(p: PrefabBuilder, shingles: Shingles,
  { xMin, xMax, z0, z1, y }: { xMin: number; xMax: number; z0: number; z1: number; y: number }) {
  const crown = Math.floor((xMax - xMin) / 2)
  for (let x = xMin; x <= xMax; x++) {
    const d = Math.min(x - xMin, xMax - x)
    p.box(x, y + d - 1, z0, x, y + d - 1, z1, shingles.shell)
    const top = d === crown ? shingles.ridge + (p.rotation + 1) % 4 : shingles.pitch + (p.rotation + (x - xMin < xMax - x ? 3 : 1)) % 4
    p.box(x, y + d, z0, x, y + d, z1, top)
  }
  return y + crown
}

/** Height of the shell under a saddle along Z at local `x`, for closing a gable below it. */
export const gableTop = (x: number, xMin: number, xMax: number, y: number) => y + Math.min(x - xMin, xMax - x) - 1

/**
 * A lean-to skirt round a rectangular core, falling from the core's walls to an eave at `y` on the outer edge.
 * Each cell takes the slope of the nearest outer edge, so the corners meet as hips.
 */
export function skirtRoof(p: PrefabBuilder, shingles: Shingles, { outer, core, y }: {
  outer: { x: number; z0: number; z1: number }; core: { x: number; z0: number; z1: number }; y: number
}) {
  for (let x = -outer.x; x <= outer.x; x++) for (let z = outer.z0; z <= outer.z1; z++) {
    if (Math.abs(x) <= core.x && z >= core.z0 && z <= core.z1) continue
    const edges = [[outer.x - Math.abs(x), x > 0 ? 1 : 3], [outer.z1 - z, 2], [z - outer.z0, 0]] as const
    const [d, dir] = edges.reduce((a, b) => b[0] < a[0] ? b : a)
    if (d > 0) p.box(x, y, z, x, y + d - 1, z, shingles.shell)
    p.cell(x, y + d, z, shingles.pitch + (p.rotation + dir) % 4)
  }
}
