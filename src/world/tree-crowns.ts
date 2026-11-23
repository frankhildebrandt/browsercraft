import { WATERLINE } from './ocean'

export type TreeKind = 'oak' | 'spruce' | 'poplar' | 'willow' | 'palm' | 'jungle' | 'pine-scrub'
export const CROWN_RADIUS = 3
type Layer = readonly [level: number, radius: number, fringe?: true]

export interface TreeAnchor {
  x: number
  y: number
  z: number
  kind: TreeKind
  height: number
  style: number
  leaves: number
  log: number
  snow: boolean
}

const shapes: Record<Exclude<TreeKind, 'oak' | 'palm'>, readonly Layer[]> = {
  spruce: [[-6, 2], [-5, 3], [-4, 1], [-3, 2], [-2, 2], [-1, 1], [0, 1], [1, 0], [2, 0]],
  poplar: [[-5, 1], [-4, 2], [-3, 2], [-2, 1], [-1, 1], [0, 1], [1, 0], [2, 0]],
  willow: [[-3, 3, true], [-2, 3, true], [-1, 3], [0, 3], [1, 2]],
  jungle: [[-4, 2], [-3, 3], [-2, 3], [-1, 3], [0, 3], [1, 2], [2, 1]],
  'pine-scrub': [[-2, 2], [-1, 3], [0, 3], [1, 2], [2, 1]],
}
const extraHeight: Record<TreeKind, number> = { oak: 0, spruce: 4, poplar: 5, willow: 0, palm: 3, jungle: 6, 'pine-scrub': 1 }

export function treeTop({ kind, height, snow }: TreeAnchor) {
  if (kind === 'palm') return trunkHeight(kind, height) + (snow ? 2 : 1)
  const top = kind === 'oak' ? 2 : shapes[kind].at(-1)![0]
  return trunkHeight(kind, height) + (snow ? 3 : top)
}

export function treeKind(surface: number, variation: number): TreeKind {
  if (surface >= 47 && variation < .61) return 'spruce'
  if (surface <= WATERLINE + 7 && variation > .38) return 'willow'
  if (variation < .23) return 'spruce'
  if (variation < .45) return 'poplar'
  if (variation > .85) return 'willow'
  return 'oak'
}

export const trunkHeight = (kind: TreeKind, height: number) => height + extraHeight[kind]

export function crownLayers(kind: Exclude<TreeKind, 'palm'>, style: number): readonly Layer[] {
  const wide = style < .55 ? 2 : 3
  return kind === 'oak' ? [[-1, wide], [0, wide], [1, 2], [2, 1]] : shapes[kind]
}
