import { selectAnchors } from 'slop3.js/terrain/anchors'
import { groveBatches } from 'slop3.js/terrain/grove'
import { hashAt } from './noise'
import { palmTip } from './palm-shape'
import { lodProfiles } from './lod-quality'
import type { LodQuality } from './lod-quality'
import type { Terrain } from './terrain'
import { treeTop } from './tree-crowns'
import type { TreeAnchor, TreeKind } from './tree-crowns'
import { LEGACY_ISLAND_WIDTH } from './grid'
import { overviewRegionSize } from './overview-region'

export interface ForestBatch {
  kind: TreeKind
  leaves: number
  log: number
  snow: boolean
  instances: Float32Array<ArrayBuffer>
}

export { treeStride as TREE_INSTANCE_STRIDE } from 'slop3.js/terrain/grove'
export const TREE_LOD_ROOT_DEPTH = 2.5

/** Pick representative trees at their actual anchors and bound instance counts on large islands. */
export function forestOverview(terrain: Terrain, quality: LodQuality = 'standard'): ForestBatch[] {
  const { minX, minZ, width, depth } = terrain
  const longest = Math.max(width, depth)
  const regional = longest > LEGACY_ISLAND_WIDTH
  const budget = regional ? Math.min(256, lodProfiles[quality].forestGrid) : lodProfiles[quality].forestGrid
  const spacing = Math.max(5, Math.ceil(longest / budget))
  const trees = selectAnchors<TreeAnchor>({ minX, minZ, width, depth, spacing }, terrain.visitTrees.bind(terrain),
    tree => hashAt(tree.x, 722, tree.z, 8041), regional ? {
      size: 6, attempts: 3,
      random: (x, z, attempt, axis) => hashAt(x, (axis ? 741 : 731) + attempt, z, 8041),
    } : undefined)
  const subdivisions = quality === 'low' || quality === 'standard' ? 1 : 8
  const regionSize = overviewRegionSize(width, depth, subdivisions)
  const batches = groveBatches(trees, { minX, minZ, regionSize },
    tree => `${tree.kind}/${tree.leaves}/${tree.log}/${tree.snow}`, tree => {
      const crown = tree.kind === 'oak' && tree.style < .55 ? .77 : 1
      const [dx, dz] = tree.kind === 'palm' ? palmTip(tree) : [0, 0]
      return [tree.x + .5, tree.y + 1 - TREE_LOD_ROOT_DEPTH, tree.z + .5, treeTop(tree) + TREE_LOD_ROOT_DEPTH,
        crown, .82 + .18 * tree.style, dx, dz]
    })
  return batches.map(({ first: { kind, leaves, log, snow }, instances }) => ({ kind, leaves, log, snow, instances }))
}
