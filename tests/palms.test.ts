import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { forestOverview, TREE_INSTANCE_STRIDE } from '../src/world/forest-overview'
import { AREA, SIZE } from '../src/world/grid'
import { palmTip } from '../src/world/palm-shape'
import { PrefabColumn } from '../src/world/prefabs/prefab-column'
import { TreePrefab } from '../src/world/prefabs/tree'
import { Terrain } from '../src/world/terrain'
import { trunkHeight } from '../src/world/tree-crowns'
import type { TreeAnchor } from '../src/world/tree-crowns'
import { World } from '../src/world/world'

test('a palm rooted on one side of a seam keeps its crown until its trunk is cut', () => {
  const tree: TreeAnchor = { x: -1, y: 4, z: 8, kind: 'palm', height: 6, style: .68, leaves: Block.PalmLeaves, log: Block.Log, snow: false }
  const [dx, dz] = palmTip(tree)
  const x = tree.x + dx, z = tree.z + dz
  const top = tree.y + trunkHeight('palm', tree.height)
  expect(x).toBeGreaterThan(0)
  const world = new World('palms', 'Suedsee:Palmenwind')
  for (const cx of [0, -1]) {
    const data = new Uint16Array(AREA * SIZE)
    data.fill(Block.Stone, 0, AREA * (tree.y + 1))
    new PrefabColumn(data, cx, 0).place(new TreePrefab(tree, 431))
    world.acceptData(cx, 0, world.request(cx, 0).revision, data)
    for (let i = 0; i < 8; i++) expect(world.gravity.advance(.1)).toBe(false)
  }
  expect(world.read(x, top, z)).toBe(Block.Log)
  expect(world.read(x, top + 1, z)).toBe(Block.PalmLeaves)
  expect(world.snapshot()).toHaveLength(0)

  expect(world.set(tree.x, tree.y + 1, tree.z, Block.Air)).toBe(true)
  for (let i = 0; i < 24; i++) world.gravity.advance(.1)
  expect(world.read(x, top, z)).not.toBe(Block.Log)
  expect(world.read(tree.x, tree.y + 1, tree.z)).toBe(Block.Log)
})

test('distant palms carry the same crown offsets as the generated trees', () => {
  const terrain = new Terrain('Suedsee:Palmenwind', undefined, 256, 'oval', 'suedsee')
  const forest = forestOverview(terrain)
  const half = terrain.width / 2
  const anchors = new Map<string, TreeAnchor>()
  terrain.visitTrees(-half, -half, half - 1, half - 1, tree => anchors.set(`${tree.x}:${tree.z}`, tree))
  const directions = new Set<string>()
  for (const batch of forest) for (let i = 0; i < batch.instances.length; i += TREE_INSTANCE_STRIDE) {
    const [x, , z, , , , dx, dz] = batch.instances.subarray(i, i + TREE_INSTANCE_STRIDE)
    expect([dx, dz]).toEqual(palmTip(anchors.get(`${Math.floor(x)}:${Math.floor(z)}`)!))
    directions.add(`${Math.sign(dx)}:${Math.sign(dz)}`)
  }
  expect(directions.size).toBeGreaterThan(3)
})
