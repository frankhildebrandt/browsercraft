import { hashAt } from './noise'
import { lodProfiles } from './lod-quality'
import type { LodQuality } from './lod-quality'
import type { Terrain } from './terrain'
import { treeTop } from './tree-crowns'
import type { TreeAnchor, TreeKind } from './tree-crowns'

export interface ForestBatch {
  kind: TreeKind
  leaves: number
  log: number
  snow: boolean
  instances: Float32Array<ArrayBuffer>
}

export const TREE_INSTANCE_STRIDE = 6

/** Pick representative trees at their actual anchors and bound instance counts on large islands. */
export function forestOverview(terrain: Terrain, quality: LodQuality = 'standard'): ForestBatch[] {
  const half = terrain.width / 2
  const spacing = Math.max(5, Math.ceil(terrain.width / lodProfiles[quality].forestGrid))
  const side = Math.ceil(terrain.width / spacing)
  const trees: Array<TreeAnchor | undefined> = Array(side ** 2)
  const ranks = new Float64Array(trees.length)
  terrain.visitTrees(-half, -half, half - 1, half - 1, tree => {
    const cell = Math.floor((tree.x + half) / spacing) + Math.floor((tree.z + half) / spacing) * side
    const rank = hashAt(tree.x, 722, tree.z, 8041)
    if (trees[cell] && ranks[cell] >= rank) return
    trees[cell] = tree
    ranks[cell] = rank
  })

  const groups = new Map<string, { tree: TreeAnchor; data: number[] }>()
  for (const tree of trees) {
    if (!tree) continue
    const key = `${tree.kind}/${tree.leaves}/${tree.log}/${tree.snow}`
    let group = groups.get(key)
    if (!group) {
      group = { tree, data: [] }
      groups.set(key, group)
    }
    const crown = tree.kind === 'oak' && tree.style < .55 ? .77 : 1
    const depth = 2.5
    group.data.push(tree.x + .5, tree.y + 1 - depth, tree.z + .5, treeTop(tree) + depth, crown, .82 + .18 * tree.style)
  }
  return [...groups.values()].map(({ tree: { kind, leaves, log, snow }, data }) =>
    ({ kind, leaves, log, snow, instances: new Float32Array(data) }))
}
