import { Block } from './blocks'
import { AREA, SIZE, columnIndex } from './grid'
import type { Vec3 } from './grid'
import { OCEAN_FLOOR, WATERLINE } from './ocean'

const LANDING_START = 118
const PIER_START = 102
const PIER_END = 123
const DECK = WATERLINE + 2
export const DOCK_POSITION: Vec3 = [.5, DECK + 1, 121.5]
export const MOORED_BOAT: Vec3 = [.5, WATERLINE + .93, 126.8]

export function atDock([x, y, z]: Vec3) {
  return x >= -2.7 && x <= 3.7 && z >= LANDING_START + .3 && z <= PIER_END + .7 &&
    y >= DECK + .8 && y <= DECK + 2
}

/** The deck, pilings and clearance are fixed infrastructure shared by all terrain versions. */
export function dockVoxel(x: number, y: number, z: number): number | undefined {
  if (z < PIER_START || z > PIER_END) return
  const wide = z >= LANDING_START
  const edge = wide ? 3 : 1
  if (x < -edge || x > edge) return
  const deck = z <= PIER_START + 1 ? DECK + 1 : DECK
  const piling = (x === -edge || x === edge) && (wide ? z === LANDING_START || z === PIER_END : z % 5 === 0)
  if (y === deck || (piling && y >= OCEAN_FLOOR && y <= deck + 1)) return Block.Dock
  if (y > deck && y <= deck + 3) return Block.Air
}

/** Stamp infrastructure after terrain generation and before applying editable cells. */
export function stampDock(data: Uint16Array, cx: number, cz: number) {
  for (let z = Math.max(cz * SIZE, PIER_START); z <= Math.min((cz + 1) * SIZE - 1, PIER_END); z++) {
    for (let x = Math.max(cx * SIZE, -3); x <= Math.min((cx + 1) * SIZE - 1, 3); x++) {
      const index = columnIndex(x - cx * SIZE, 0, z - cz * SIZE)
      for (let y = OCEAN_FLOOR; y <= DECK + 4; y++) {
        const id = dockVoxel(x, y, z)
        if (id !== undefined) data[index + y * AREA] = id
      }
    }
  }
}
