import { blocks } from '../blocks/catalog'
import { cellCoordinates } from './grid'
import type { Vec3 } from './grid'
import { isLava } from './lava-level'

export const CONSTRUCTION_TILE = 32

export interface ConstructionTile {
  coord: Vec3
  cells: Map<number, number>
}

export const tileCoord = (cell: Vec3): Vec3 => [
  Math.floor(cell[0] / CONSTRUCTION_TILE), Math.floor(cell[1] / CONSTRUCTION_TILE), Math.floor(cell[2] / CONSTRUCTION_TILE),
]

function structural(id?: number) {
  if (id === undefined) return false
  const kind = blocks[id]?.render
  return (kind === 'opaque' && !isLava(id)) || kind === 'architecture' || kind === 'furniture' || kind === 'foliage'
}

export class ConstructionTiles {
  private readonly tiles = new Map<string, ConstructionTile>()

  get(key: string) { return this.tiles.get(key) }
  keys() { return this.tiles.keys() }

  set(index: number, block?: number): string[] {
    const cell = cellCoordinates(index)
    const coord = tileCoord(cell)
    const key = coord.join(',')
    let tile = this.tiles.get(key)
    const id = structural(block) ? block : undefined
    if (tile?.cells.get(index) === id) return []
    if (id === undefined) {
      tile!.cells.delete(index)
      if (!tile!.cells.size) this.tiles.delete(key)
    } else {
      if (!tile) this.tiles.set(key, tile = { coord, cells: new Map() })
      tile.cells.set(index, id)
    }

    const dirty = [key]
    for (const axis of [0, 1, 2]) {
      const local = cell[axis] - coord[axis] * CONSTRUCTION_TILE
      if (local !== 0 && local !== CONSTRUCTION_TILE - 1) continue
      const adjacent: Vec3 = [...coord]
      adjacent[axis] += local === 0 ? -1 : 1
      const neighbor = adjacent.join(',')
      if (this.tiles.has(neighbor)) dirty.push(neighbor)
    }
    return dirty
  }

  /** Include one neighboring cell along each edge for face culling and connected parts. */
  payload(tile: ConstructionTile): Float64Array<ArrayBuffer> {
    const values: number[] = []
    for (const [index, block] of tile.cells) values.push(index, block)
    for (const axis of [0, 1, 2]) {
      for (const offset of [-1, 1]) {
        const coord: Vec3 = [...tile.coord]
        coord[axis] += offset
        const neighbor = this.tiles.get(coord.join(','))
        if (!neighbor) continue
        const edge = tile.coord[axis] * CONSTRUCTION_TILE + (offset < 0 ? -1 : CONSTRUCTION_TILE)
        for (const [index, block] of neighbor.cells) {
          if (cellCoordinates(index)[axis] === edge) values.push(index, block)
        }
      }
    }
    return new Float64Array(values)
  }
}
