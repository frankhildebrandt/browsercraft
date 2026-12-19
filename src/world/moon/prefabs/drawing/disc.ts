import { inDisc, onOutline } from '../../../prefabs/island/parts/glass-bud/plan'
import type { PrefabBuilder } from '../../../prefabs/island/prefab-builder'

/** Visit every column of a disc round the local axis. */
export function eachInDisc(radius: number, visit: (x: number, z: number) => void) {
  for (let x = -radius; x <= radius; x++) for (let z = -radius; z <= radius; z++) if (inDisc(radius, x, z)) visit(x, z)
}

/** Lay a round slab one row at a time. */
export function disc(p: PrefabBuilder, radius: number, y: number, block: number, height = 1) {
  for (let x = -radius; x <= radius; x++) {
    let half = radius
    while (!inDisc(radius, x, half)) half--
    p.box(x, y, -half, x, y + height - 1, half, block)
  }
}

/** Trace only the edge of a disc, `height` rows high. */
export function hoop(p: PrefabBuilder, radius: number, y: number, block: number, height = 1) {
  eachInDisc(radius, (x, z) => {
    if (onOutline(radius, x, z)) p.box(x, y, z, x, y + height - 1, z, block)
  })
}
