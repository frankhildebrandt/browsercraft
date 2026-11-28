import { expect, test } from 'vitest'
import { bodyClear, PlayerController } from '../src/game/player'
import { Block } from '../src/world/block-ids'
import { cellIndex, chunkOf, columnIndex, localOf, type BlockReader, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { Terrain } from '../src/world/terrain'

const sites = [
  { biome: 'sturmwerften', id: 'hamburger-rathaus', seed: 2, position: [134, 47, -100], furnishing: Block.DiningTable },
  { biome: 'kronenfall', id: 'koelner-dom', seed: 1, position: [-58, 71, -111], furnishing: Block.WoodenSeat },
  { biome: 'urban', id: 'deutscher-bundestag', seed: 0, position: [150, 41, -28], furnishing: Block.UpholsteredBench },
] as const

function walk(read: BlockReader, from: Vec3, to: Vec3) {
  const [x, y, z] = from
  const player = new PlayerController({ position: [x + .5, y, z + .5], yaw: Math.atan2(x - to[0], z - to[2]), pitch: 0 }, read)
  expect(bodyClear(player.pose.position, read)).toBe(true)
  for (let step = 0; step < 720; step++) {
    const [px, , pz] = player.pose.position
    if (Math.hypot(px - to[0] - .5, pz - to[2] - .5) < .25) break
    player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, 1 / 60)
  }
  const [px, py, pz] = player.pose.position
  expect(Math.hypot(px - to[0] - .5, pz - to[2] - .5)).toBeLessThan(.25)
  expect(py).toBeCloseTo(to[1])
}

function enter(p: IslandPrefab, read: BlockReader) {
  const [x, ground, z] = p.accessPoints[0].at
  walk(read, [x, ground + 1, z], p.world(0, 1, 0))
}

test.each(sites)('$id has a furnished interior reachable in every orientation', ({ biome, id, furnishing }) => {
  const design = islandPrefabCatalog.regionalFor(biome).find(design => design.id === id)!
  for (const rotation of [0, 1, 2, 3]) {
    const p = new IslandPrefab(design, [-16, 52, 15], 23 + rotation, prefabPalette(biome, design, 0), () => 48, undefined, rotation)
    const voxels = new Map([...p.overview()].map(([at, block]) => [cellIndex(...at), block]))
    const read: BlockReader = (x, y, z) => voxels.get(cellIndex(x, y, z)) ?? (y <= 48 ? Block.Stone : Block.Air)
    expect([...voxels.values()]).toContain(furnishing)
    enter(p, read)
    if (id === 'hamburger-rathaus') {
      for (const side of [-1, 1]) walk(read, p.world(0, 1, 0), p.world(side * 7, 1, 0))
    } else if (id === 'koelner-dom') {
      walk(read, p.world(0, 1, 0), p.world(0, 1, -p.length + 4))
    } else {
      const x = p.width - 3
      walk(read, p.world(x, 1, 5), p.world(x, 9, -4))
      walk(read, p.world(x, 9, -4), p.world(x - 2, 9, -4))
      walk(read, p.world(x - 2, 9, -4), p.world(x - 2, 9, 8))
      walk(read, p.world(x - 2, 9, 8), p.world(0, 9, 8))
      walk(read, p.world(0, 9, 8), p.world(0, 9, 5))
    }
  }
})

test.each(sites)('$id can be entered in the generated chunks of its example island', ({ biome, id, seed, position }) => {
  const terrain = new Terrain(`${biome}:Stadtreise ${seed}~reich`, undefined, 768, 'oval')
  const p = terrain.prefabAt([...position])!
  expect(p?.design.id).toBe(id)
  const columns = new Map<string, Uint16Array>()
  const read: BlockReader = (x, y, z) => {
    const cx = chunkOf(x), cz = chunkOf(z), key = `${cx},${cz}`
    if (!columns.has(key)) columns.set(key, terrain.generate(cx, cz))
    return columns.get(key)![columnIndex(localOf(x), y, localOf(z))] ?? Block.Air
  }
  enter(p, read)
})
