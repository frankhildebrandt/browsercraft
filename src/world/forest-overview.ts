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

export const TREE_INSTANCE_STRIDE = 8
export const TREE_LOD_ROOT_DEPTH = 2.5

/** Pick representative trees at their actual anchors and bound instance counts on large islands. */
export function forestOverview(terrain: Terrain, quality: LodQuality = 'standard'): ForestBatch[] {
  const { minX, minZ, maxX, maxZ, width, depth } = terrain
  const longest = Math.max(width, depth)
  const regional = longest > LEGACY_ISLAND_WIDTH
  const budget = regional ? Math.min(256, lodProfiles[quality].forestGrid) : lodProfiles[quality].forestGrid
  const spacing = Math.max(5, Math.ceil(longest / budget))
  const side = Math.ceil(terrain.width / spacing)
  const rows = Math.ceil(depth / spacing)
  const trees: Array<TreeAnchor | undefined> = Array(side * rows)
  const ranks = new Float64Array(trees.length)
  const accept = (tree: TreeAnchor) => {
    const cell = Math.floor((tree.x - minX) / spacing) + Math.floor((tree.z - minZ) / spacing) * side
    const rank = hashAt(tree.x, 722, tree.z, 8041)
    if (trees[cell] && ranks[cell] >= rank) return
    trees[cell] = tree
    ranks[cell] = rank
  }
  if (!regional) terrain.visitTrees(minX, minZ, maxX, maxZ, accept)
  else {
    // Sample small patches of real anchors instead of enumerating the entire regional forest.
    for (let row = 0; row < rows; row++) for (let col = 0; col < side; col++) {
      const left = minX + col * spacing, top = minZ + row * spacing
      const right = Math.min(maxX, left + spacing - 1), bottom = Math.min(maxZ, top + spacing - 1)
      for (let attempt = 0; attempt < 3 && !trees[col + row * side]; attempt++) {
        const x = left + Math.floor(hashAt(col, 731 + attempt, row, 8041) * Math.max(1, right - left - 4))
        const z = top + Math.floor(hashAt(col, 741 + attempt, row, 8041) * Math.max(1, bottom - top - 4))
        terrain.visitTrees(x, z, Math.min(x + 5, right), Math.min(z + 5, bottom), accept)
      }
    }
  }

  const groups = new Map<string, { tree: TreeAnchor; data: number[] }>()
  const subdivisions = quality === 'low' || quality === 'standard' ? 1 : 8
  const regionSize = overviewRegionSize(width, depth, subdivisions)
  for (const tree of trees) {
    if (!tree) continue
    const regionX = Math.floor((tree.x - minX) / regionSize), regionZ = Math.floor((tree.z - minZ) / regionSize)
    const key = `${regionX},${regionZ}/${tree.kind}/${tree.leaves}/${tree.log}/${tree.snow}`
    let group = groups.get(key)
    if (!group) {
      group = { tree, data: [] }
      groups.set(key, group)
    }
    const crown = tree.kind === 'oak' && tree.style < .55 ? .77 : 1
    const depth = TREE_LOD_ROOT_DEPTH
    const [leanX, leanZ] = tree.kind === 'palm' ? palmTip(tree) : [0, 0]
    group.data.push(tree.x + .5, tree.y + 1 - depth, tree.z + .5, treeTop(tree) + depth, crown, .82 + .18 * tree.style, leanX, leanZ)
  }
  return [...groups.values()].map(({ tree: { kind, leaves, log, snow }, data }) =>
    ({ kind, leaves, log, snow, instances: new Float32Array(data) }))
}
