import type { PrefabBuilder } from '../../prefab-builder'

/** Radii and floor heights shared by the basin, the bell and the guide frame. All rings turn around the local axis. */
export const WORKS = {
  bell: 6, pool: 7, rim: 10,
  /** Floor block of the walk round the basin and of the ring high in the frame. */
  walk: 2, deck: 18,
} as const

/** Columns of the stair tower beside the basin. Its corner near the axis is one of the frame's standards. */
export const TOWER = { x0: 4, x1: 8, z0: 9, z1: 13 } as const

/** The gauge house behind the basin's front and the yard before it. */
export const HOUSE = { half: 3, back: 11, front: 16, yard: 18 } as const

/** Materials the seed chooses for the sheet metal and the frame around it. */
export interface WorksStyle {
  readonly sheet: number
  readonly rivets: number
  readonly beam: number
  readonly rail: number
  /** Rows of rivets showing above the basin, three blocks apart. */
  readonly rows: number
}

/** Top course of the bell's wall below its crown. */
export const bellTop = ({ rows }: Pick<WorksStyle, 'rows'>) => 1 + 3 * rows

/** Whether a column lies in a disc drawn with the roundest outline the grid allows. */
export const inDisc = (radius: number, x: number, z: number) => Math.hypot(x, z) < radius + .5

/** The outermost cells of a disc, joined edge to edge so that rails on them leave no gap. */
export function onOutline(radius: number, x: number, z: number) {
  if (!inDisc(radius, x, z)) return false
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (!inDisc(radius, x + dx, z + dz)) return true
  return false
}

/** Visit every column of a disc. */
export function eachColumn(radius: number, visit: (x: number, z: number) => void) {
  for (let x = -radius; x <= radius; x++) for (let z = -radius; z <= radius; z++) if (inDisc(radius, x, z)) visit(x, z)
}

/** The eight standards stand in pairs left and right of each axis, all equally far from the bell. */
export const standards = [[4, 9], [9, 4], [9, -4], [4, -9], [-4, -9], [-9, -4], [-9, 4], [-4, 9]] as const

/** Window panes facing local Z. */
export const alongX = (p: PrefabBuilder, window: number) => window + p.rotation % 2
