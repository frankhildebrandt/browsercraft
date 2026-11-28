import { expect, test } from 'vitest'
import { PlayerController } from '../src/game/player'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { Block, Item } from '../src/world/block-ids'
import { columnVoxel } from '../src/world/column-voxels'
import { chunkOf, columnKey, localOf, type Vec3 } from '../src/world/grid'
import { IslandShape } from '../src/world/island-shape'
import { chooseCitadelRidge } from '../src/world/prefabs/ice-citadel/ridge'
import { Terrain } from '../src/world/terrain'

function reader(t: Terrain) {
  const cache = new Map<string, ReturnType<Terrain['generateColumn']>>()
  return (x: number, y: number, z: number) => {
    const cx = chunkOf(x), cz = chunkOf(z), key = columnKey(cx, cz)
    let col = cache.get(key)
    if (!col) { col = t.generateColumn(cx, cz); cache.set(key, col) }
    return columnVoxel({ data: col.data, sections: col.sections, oceanFloor: col.oceanFloor ?? undefined }, localOf(x), y, localOf(z))
  }
}

function walk(player: PlayerController, [x, y, z]: Vec3) {
  for (let tick = 0; tick < 17000; tick++) {
    const [px, py, pz] = player.pose.position, d = Math.hypot(px - x, pz - z)
    if (d < .21 && Math.abs(py - y) < .1 && player.grounded) {
      player.stopHorizontal()
      return
    }
    player.pose.yaw = Math.atan2(px - x, pz - z)
    player.step({ forward: Math.min(1, d * 1.5), strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  throw new Error(`Walk from ${player.pose.position} to ${[x, y, z]} stalled`)
}

test('only suitable snow islands are surveyed for a summit citadel', () => {
  const island = new IslandShape(71, 3072, 'oval')
  const unsampled = () => { throw new Error('Unexpected summit survey') }
  expect(chooseCitadelRidge('wueste', 'reich', island, 71, unsampled)).toBeUndefined()
  expect(chooseCitadelRidge('reifgrat', 'wild', island, 71, unsampled)).toBeUndefined()
  expect(chooseCitadelRidge('reifgrat', 'reich', new IslandShape(71, 512), 71, unsampled)).toBeUndefined()
})

test.each([
  ['frostfjord', 1005, 3072, 256, 512, 128],
  ['reifgrat', 182, 4096, 512, 1024, 256],
] as const)('the %s citadel spans its real masonry bounds and has a continuous climb from the pass to the throne', (biome, seed, span, w, l, h) => {
  const t = new Terrain(`${biome}:Schwarzreif ${seed}~reich`, undefined, span, 'oval', biome)
  const p = t.prefabs.find(site => site.design.id === 'blackfrost-citadel')!
  expect(p).toBeDefined()
  expect([p.maxX - p.minX + 1, p.maxZ - p.minZ + 1].sort((a, b) => a - b)).toEqual([w, l])
  expect(p.topY - p.minY + 1).toBe(h)
  const read = reader(t), keep = Number(p.configuration.get('Thronsaal Z')), rise = Math.floor(h * .23)
  const at = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  const approach = at(0, 0, l / 2 + 2)
  approach[1] = t.surface(Math.floor(approach[0]), Math.floor(approach[2])) + 1
  const player = new PlayerController({ position: [...approach], yaw: 0, pitch: 0 }, read)
  const landing = at(0, rise + 10, keep - 4)
  walk(player, landing)
  walk(player, at(5, rise + 10, keep - 4))
  const gift = p.chests.find(chest => chest.loot.some(stack => stack.id === Item.Sapphire))!
  expect(read(...gift.at)).toBe(Block.Chest)
  expect(p.chests.length).toBe(5)
  for (const chest of p.chests) expect(read(...chest.at)).toBe(Block.Chest)
  walk(player, landing)
  walk(player, approach)
  const stable = new Terrain(t.biome + ':Schwarzreif ' + seed + '~reich', undefined, span, 'oval', biome)
  const again = stable.prefabs.find(site => site.design.id === p.design.id)!
  expect(again.landmarkData().volumes).toEqual(p.landmarkData().volumes)
}, 120000)
