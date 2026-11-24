import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { cellIndex, chunkOf, sameCell, type Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import villa from '../src/world/prefabs/island/definitions/expeditions/terrace-villa'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { World } from '../src/world/world'

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]
const forward = { forward: 1, strafe: 0, jump: false, descend: false, fast: false }

function walk(player: PlayerController, target: Vec3) {
  const distance = () => Math.hypot(target[0] - player.pose.position[0], target[2] - player.pose.position[2])
  player.pose.yaw = Math.atan2(player.pose.position[0] - target[0], player.pose.position[2] - target[2])
  for (let tick = 0; tick < 160 && distance() > .22; tick++) player.step(forward, SIMULATION_STEP)
  expect(distance()).toBeLessThan(.38)
  expect(player.pose.position[1]).toBeCloseTo(target[1], 0)
}

test('terrace seeds vary the bedrooms and climbable retaining tiers', () => {
  const variants = Array.from({ length: 40 }, (_, i) => new IslandPrefab(villa, [60, 57, 20],
    seedHash(`Teegarten ${i}`), prefabPalette('nebelterrassen', villa, i), () => 56, undefined, i % 4))
  const values = (key: string) => new Set(variants.map(p => p.configuration.get(key)))
  expect(values('Terrassen')).toEqual(new Set([2, 3, 4]))
  expect(values('Stufen je Terrasse')).toEqual(new Set([2, 3]))
  expect(values('Herbergsplan').size).toBe(3)
  expect(Math.max(...[...values('Herbergsräume')].map(Number))).toBe(7)
  for (const p of variants) {
    const levels = Number(p.configuration.get('Terrassen')), rise = Number(p.configuration.get('Stufen je Terrasse'))
    const route = p.configuration.get('Herbergsplan')
    const map = new Map([...p.overview()].map(([at, id]) => [cellIndex(...at), id]))
    const read = (x: number, y: number, z: number) => map.get(cellIndex(x, y, z)) ?? (y < p.y ? Block.Stone : Block.Air)
    const at = (x: number, y: number, z: number) => center(p.world(x, y, z))
    const player = new PlayerController({ position: at(0, 1, p.length - .4), yaw: 0, pitch: 0 }, read)
    for (let row = 1; row < levels; row++) {
      const lane = route === 'Mittelachse' ? 0 : (row % 2 ? -2 : 2) * (route === 'Westkehren' ? 1 : -1)
      const next = p.length - row * 5
      const y = 1 + (row - 1) * rise
      walk(player, at(lane, y, next + 4))
      walk(player, at(lane, y, next + rise))
      walk(player, at(lane, y + rise, next - 1))
    }
    expect(p.chests).toHaveLength(2)
  }
})

test('the bath stone starts and stops mist in the generated terrace inn', () => {
  const seed = 'nebelterrassen:Expedition 0~reich'
  const world = new World('terrace', seed, [], undefined, true, undefined, 1024, 'oval', 'nebelterrassen')
  const site = world.terrain.prefabs.find(p => p.design === villa)!
  expect(site).toBeDefined()
  for (let cz = chunkOf(site.minZ); cz <= chunkOf(site.maxZ); cz++) for (let cx = chunkOf(site.minX); cx <= chunkOf(site.maxX); cx++) {
    world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
  }
  const last = Number(site.configuration.get('Terrassen')) - 1
  const y = last * Number(site.configuration.get('Stufen je Terrasse')), front = site.length - last * 5
  const stone = site.world(0, y + 1, front - 7)
  const session = new Session(world.id, villa.name, seed, 'collect', undefined, new IslandSimulation(world))
  session.player.teleport({ position: center(site.world(0, y + 1, front - 4)), yaw: -site.rotation * Math.PI / 2, pitch: -.34 })
  const interaction = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
  const use = () => interaction.step({ mine: false, place: true, interact: true, force: false }, .25, stone)
  expect(world.baseAt(...stone)).toBe(Block.BathStone)
  expect(world.submerged(...site.world(0, y + .2, front - 6))).toBe(true)
  use()
  expect(world.baseAt(...stone)).toBe(Block.SteamingBathStone)
  expect(session.island.fire.sources().find(source => sameCell(source.cell, stone))?.light.particles?.motion).toBe('mist')
  use()
  expect(world.baseAt(...stone)).toBe(Block.BathStone)
  expect(session.island.fire.sources().some(source => sameCell(source.cell, stone))).toBe(false)
})
