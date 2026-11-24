import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController, bodyClear } from '../src/game/player'
import { Session } from '../src/game/session'
import { toggledGate } from '../src/world/architecture-blocks'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import hangkloster from '../src/world/prefabs/island/definitions/mountain/landmarks/hangkloster'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { World } from '../src/world/world'

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

test('the hillside cloister varies its rock-cut cells and lets players descend to the reliquary', () => {
  const counts = new Set<number>()
  const depths = new Set<number>()
  const sides = new Set<number>()
  const ages = new Set<string | number | undefined>()
  for (let seed = 0; seed < 24; seed++) {
    const palette = prefabPalette('alpen', hangkloster, seed)
    const p = new IslandPrefab(hangkloster, [12, 80, -24], seedHash(`Felskapelle ${seed}`), palette, () => 78, undefined, seed % 4)
    const { configuration } = p
    const depth = Number(configuration.get('Felskammern-Tiefe'))
    const x = Number(configuration.get('Treppenachse'))
    counts.add(Number(configuration.get('Felskammern')))
    depths.add(depth)
    sides.add(x)
    ages.add(configuration.get('Erhaltungszustand'))
    expect(depth).toBeGreaterThanOrEqual(4)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].at[1]).toBe(p.y - depth + 1)
    expect(p.chests[0].loot.length).toBeGreaterThan(0)
    expect(p.writtenBlock(p.world(0, -depth + 1, -2))).toBe(Block.StoneGate + p.rotation % 2)
    const start = center(p.world(x, 1, p.length - 1))
    const target = center(p.world(x, -depth + 1, 1))
    const read = (x: number, y: number, z: number) => p.writtenBlock([x, y, z]) ?? (y <= 78 ? Block.Stone : Block.Air)
    expect(bodyClear(start, read)).toBe(true)
    const player = new PlayerController({ position: start, yaw: -p.rotation * Math.PI / 2, pitch: 0 }, read)
    const distance = () => Math.hypot(...player.pose.position.map((coordinate, axis) => coordinate - target[axis]))
    for (let tick = 0; tick < 160 && distance() > .28; tick++) {
      player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, 1 / 60)
    }
    expect(distance(), `seed ${seed}`).toBeLessThan(.45)
    expect(bodyClear(center(p.world(0, -depth + 1, 1)), read)).toBe(true)
  }
  expect(counts).toEqual(new Set([2, 3, 4]))
  expect(depths).toEqual(new Set([4, 5, 6]))
  expect(sides).toEqual(new Set([-5, 5]))
  expect(ages.size).toBe(3)
})

test('the generated Alpine cloister connects its trails to a dry undercroft with a working gate and loot', () => {
  const seed = 'alpen:Felskapelle 18~reich'
  const world = new World('cloister', seed, [], undefined, true, undefined, 1024, 'oval', 'alpen')
  const p = world.terrain.prefabs.find(prefab => prefab.design === hangkloster)!
  expect(p.configuration.get('Zugang')).toBe('Ausgeschilderter Weg vom Bootssteg')
  const depth = Number(p.configuration.get('Felskammern-Tiefe'))
  const gate = p.world(0, -depth + 1, -2)
  for (let cz = chunkOf(p.minZ); cz <= chunkOf(p.maxZ); cz++) {
    for (let cx = chunkOf(p.minX); cx <= chunkOf(p.maxX); cx++) {
      world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
    }
  }
  const closed = world.baseAt(...gate)
  expect(closed).toBe(Block.StoneGate + p.rotation % 2)
  expect(bodyClear(center(gate), world.read)).toBe(false)
  const session = new Session(world.id, p.design.name, seed, 'collect', undefined, new IslandSimulation(world))
  const position = center(p.world(0, -depth + 1, 0))
  const yaw = -p.rotation * Math.PI / 2
  session.player.teleport({ position, yaw, pitch: -.45 })
  const interaction = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
  interaction.step({ mine: false, place: true, force: false }, SIMULATION_STEP, gate)
  expect(world.baseAt(...gate)).toBe(toggledGate(closed))
  const entrance = center(p.world(0, -depth + 1, -5))
  const distance = () => Math.hypot(...session.player.pose.position.map((coordinate, axis) => coordinate - entrance[axis]))
  for (let tick = 0; tick < 160 && distance() > .28; tick++) {
    session.player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  expect(distance()).toBeLessThan(.45)
  expect(world.submerged(...entrance)).toBe(false)
  const [chest] = p.chests
  expect(world.chests.read(chest.at).count(Item.SilverIngot)).toBeGreaterThanOrEqual(2)
})
