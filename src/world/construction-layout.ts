import { packRuns, runCells, RunLayout, type RunTile } from 'slop3.js/voxel/runs'
import { cellCoordinates, cellIndex, type Vec3 } from './grid'

export { RUN_SIDE as CONSTRUCTION_TILE, runBlock as constructionBlock, tileCoord, type RunTile as ConstructionRuns } from 'slop3.js/voxel/runs'

export function constructionCells(tile: RunTile, include?: (id: number) => boolean, axis?: number, edge?: number) {
  return runCells(cellIndex, tile, include, axis, edge)
}

export class ConstructionLayout extends RunLayout {
  constructor(data: RunTile[] = []) { super(data, cellIndex, cellCoordinates) }
}

export function packConstructions(source: Iterable<[Vec3, number]>) {
  return new ConstructionLayout(packRuns(source))
}
