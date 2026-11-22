import { Block } from './blocks'
import { WATERLINE } from './ocean'
import { hashAt } from './noise'

export type TreeKind = 'oak' | 'spruce' | 'poplar' | 'willow'
export const CROWN_RADIUS = 3
type Layer = readonly [level: number, radius: number, fringe?: true]
type Stamp = (x: number, y: number, z: number, block: number) => void

const shapes: Record<Exclude<TreeKind, 'oak'>, readonly Layer[]> = {
  spruce: [[-6, 2], [-5, 3], [-4, 1], [-3, 2], [-2, 2], [-1, 1], [0, 1], [1, 0], [2, 0]],
  poplar: [[-5, 1], [-4, 2], [-3, 2], [-2, 1], [-1, 1], [0, 1], [1, 0], [2, 0]],
  willow: [[-3, 3, true], [-2, 3, true], [-1, 3], [0, 3], [1, 2]],
}
const extraHeight: Record<TreeKind, number> = { oak: 0, spruce: 4, poplar: 5, willow: 0 }

export function treeKind(surface: number, variation: number): TreeKind {
  if (surface >= 47 && variation < .61) return 'spruce'
  if (surface <= WATERLINE + 7 && variation > .38) return 'willow'
  if (variation < .23) return 'spruce'
  if (variation < .45) return 'poplar'
  if (variation > .85) return 'willow'
  return 'oak'
}

export function stampTree(
  set: Stamp, kind: TreeKind, x: number, y: number, z: number,
  baseHeight: number, style: number, seed: number,
) {
  const height = baseHeight + extraHeight[kind]
  for (let rise = 1; rise <= height; rise++) set(x, y + rise, z, Block.Log)
  const wide = style < .55 ? 2 : 3
  const layers: readonly Layer[] = kind === 'oak' ? [[-1, wide], [0, wide], [1, 2], [2, 1]] : shapes[kind]
  for (const [level, radius, fringe] of layers) {
    for (let dz = -radius; dz <= radius; dz++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const distance = Math.abs(dx) + Math.abs(dz)
        const detail = hashAt(x + dx, y + level, z + dz, seed)
        if (distance > radius * 1.65 && detail < .85) continue
        if (fringe && (distance < radius || detail < (level === -3 ? .46 : .23))) continue
        set(x + dx, y + height + level, z + dz, Block.Leaves)
      }
    }
  }
}
