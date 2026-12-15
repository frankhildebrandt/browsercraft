import { VoxelEdits, type EditTile } from 'slop3.js/voxel/edits'
import { blocks } from '../blocks/catalog'
import { cellCoordinates } from './grid'
import { isLava } from './lava-level'
import { constructionBlock, constructionCells, CONSTRUCTION_TILE } from './construction-layout'
import type { ConstructionLayout, ConstructionRuns } from './construction-layout'
export { tileCoord, CONSTRUCTION_TILE } from './construction-layout'

export type ConstructionTile = EditTile<ConstructionRuns>

function structural(id?: number) {
  if (id === undefined) return false
  const kind = blocks[id]?.render
  return (kind === 'opaque' && !isLava(id)) || kind === 'architecture' || kind === 'furniture' || kind === 'foliage'
}

/** Keep block eligibility and compressed prefab access on the game side. */
export class ConstructionTiles extends VoxelEdits<ConstructionRuns> {
  constructor(layout?: ConstructionLayout) {
    super(CONSTRUCTION_TILE, cellCoordinates, layout && {
      tiles: layout.data,
      read: (base, cell) => {
        const id = constructionBlock(base, cell)
        return structural(id) ? id : undefined
      },
      entries: (base, axis, edge) => constructionCells(base, structural, axis, edge),
    })
  }

  override set(index: number, block?: number) {
    return super.set(index, structural(block) ? block : undefined)
  }
}
