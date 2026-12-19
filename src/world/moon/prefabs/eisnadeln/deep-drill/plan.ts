import { Block as B } from '../../../../block-ids'

/** The square shaft: the half-width its stair runs on, the wall around it and the drop of one flight. */
export const SHAFT = { stair: 3, wall: 4, flight: 5, flights: 7 } as const
/** Block height of the shelf round the lake, where the stair arrives. */
export const SHELF = -SHAFT.flight * SHAFT.flights
/** The hollow under the ice and the lake in it. Both lie so far behind the shaft that the last landing but one overlooks them. */
export const CAVERN = { z: -13, radius: 15, height: 15 } as const
export const LAKE = { z: -17, radius: 8.4, floor: SHELF - 3 } as const
/** The melted pool right under the bit. */
export const POOL = 1.5

/** Height of the cavern vault over a column, or undefined outside the hollow. */
export function vault(x: number, z: number) {
  const reach = Math.hypot(x, z - CAVERN.z) / CAVERN.radius
  if (reach < 1) return SHELF + Math.max(3, Math.round(CAVERN.height * Math.sqrt(1 - reach * reach)))
}

/** Yearly layers of the ice by depth. The thin dark ones are ash. */
const layers = [[3, B.Snow], [8, B.Ice], [9, B.Obsidian], [13, B.Rimeglass], [15, B.Snow], [19, B.Ice], [20, B.Obsidian],
  [21, B.Ice], [22, B.Obsidian], [27, B.Rimeglass], [30, B.StormCopper]] as const

export const layerAt = (depth: number) => layers.find(([end]) => depth < end)?.[1] ?? B.BlueSlate
