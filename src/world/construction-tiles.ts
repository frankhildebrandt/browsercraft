import { blocks } from '../blocks/catalog'
import { cellCoordinates } from './grid'
import type { Vec3 } from './grid'
import { isLava } from './lava-level'

import { constructionBlock, constructionCells, tileCoord, CONSTRUCTION_TILE } from './construction-layout'
import type { ConstructionLayout, ConstructionRuns } from './construction-layout'
export { tileCoord, CONSTRUCTION_TILE } from './construction-layout'

export interface ConstructionTile {
  coord: Vec3
  base?: ConstructionRuns
  cells: Map<number, number>
}

function structural(id?: number) {
  if (id === undefined) return false
  const kind = blocks[id]?.render
  return (kind === 'opaque' && !isLava(id)) || kind === 'architecture' || kind === 'furniture' || kind === 'foliage'
}

export class ConstructionTiles {
  private readonly tiles = new Map<string, ConstructionTile>()

  constructor(layout?: ConstructionLayout) {
    for (const base of layout?.data ?? []) {
      this.tiles.set(base.coord.join(','), { coord: base.coord, base, cells: new Map() })
    }
  }

  get(key: string) { return this.tiles.get(key) }
  keys() { return this.tiles.keys() }

  set(index: number, block?: number): string[] {
    const cell = cellCoordinates(index)
    const coord = tileCoord(cell)
    const key = coord.join(',')
    let tile = this.tiles.get(key)
    const id = structural(block) ? block : undefined
    const generated = tile?.base && constructionBlock(tile.base, cell)
    const baseId = structural(generated) ? generated : undefined
    const before = tile?.cells.get(index) ?? baseId
    if ((before || undefined) === id) return []
    if (id === baseId) {
      tile!.cells.delete(index)
      if (!tile!.base && !tile!.cells.size) this.tiles.delete(key)
    } else {
      if (!tile) this.tiles.set(key, tile = { coord, cells: new Map() })
      tile.cells.set(index, id ?? 0)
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
    const collect = (source: ConstructionTile, axis?: number, edge?: number) => {
      if (source.base) for (const [index, id] of constructionCells(source.base, structural, axis, edge)) {
        if (!source.cells.has(index)) values.push(index, id)
      }
      for (const [index, id] of source.cells) {
        if (id && (axis === undefined || cellCoordinates(index)[axis] === edge)) values.push(index, id)
      }
    }
    collect(tile)
    for (const axis of [0, 1, 2]) {
      for (const offset of [-1, 1]) {
        const coord: Vec3 = [...tile.coord]
        coord[axis] += offset
        const neighbor = this.tiles.get(coord.join(','))
        if (!neighbor) continue
        const edge = tile.coord[axis] * CONSTRUCTION_TILE + (offset < 0 ? -1 : CONSTRUCTION_TILE)
        collect(neighbor, axis, edge)
      }
    }
    return new Float64Array(values)
  }
}
