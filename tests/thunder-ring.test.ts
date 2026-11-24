import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController, bodyClear } from '../src/game/player'
import { Session } from '../src/game/session'
import { toggledGate } from '../src/world/architecture-blocks'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, sameCell, type Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import ring from '../src/world/prefabs/island/definitions/expeditions/thunder-ring'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { World } from '../src/world/world'

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

test('wind rings vary their stone circles and have a walkable stair to the central weather chamber', () => {
  const rooms = new Set<number>()
  const layouts = new Set<string | number | undefined>()
  const depths = new Set<number>()
  for (let seed = 0; seed < 24; seed++) {
    const p = new IslandPrefab(ring, [17, 78, -39], seedHash(`Windgrab ${seed}`), prefabPalette('donnerweiden', ring, seed),
      () => 75, undefined, seed % 4)
    const depth = Number(p.configuration.get('Kammertiefe'))
    const stair = Number(p.configuration.get('Treppenachse'))
    rooms.add(Number(p.configuration.get('Wetterkammern')))
    layouts.add(p.configuration.get('Ringform'))
    depths.add(depth)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].at[1]).toBe(p.y - depth + 1)
    const read = (x: number, y: number, z: number) => p.writtenBlock([x, y, z]) ?? (y <= 75 ? Block.Stone : Block.Air)
    const start = center(p.world(stair, 1, p.length - 1))
    const target = center(p.world(stair, -depth + 1, 1))
    expect(bodyClear(start, read)).toBe(true)
    const player = new PlayerController({ position: start, yaw: -p.rotation * Math.PI / 2, pitch: 0 }, read)
    const distance = () => Math.hypot(...player.pose.position.map((value, axis) => value - target[axis]))
    for (let tick = 0; tick < 220 && distance() > .3; tick++) {
      player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, 1 / 60)
    }
    expect(distance(), `seed ${seed}`).toBeLessThan(.45)
  }
  expect(rooms).toEqual(new Set([2, 3, 4]))
  expect(layouts.size).toBe(3)
  expect(depths).toEqual(new Set([5, 6, 7]))
})

test('the generated wind ring keeps its collectors lit above and below ground and opens its logbook bay', () => {
  const seed = 'donnerweiden:Expedition 1~reich'
  const world = new World('wind-ring', seed, [], undefined, true, undefined, 1024, 'oval', 'donnerweiden')
  const p = world.terrain.prefabs.find(prefab => prefab.design === ring)!
  const floor = -Number(p.configuration.get('Kammertiefe'))
  const bank = Math.sign(Number(p.configuration.get('Treppenachse')))
  const gate = p.world(bank * 4, floor + 1, -2)
  for (let cz = chunkOf(p.minZ); cz <= chunkOf(p.maxZ); cz++) {
    for (let cx = chunkOf(p.minX); cx <= chunkOf(p.maxX); cx++) {
      world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
    }
  }
  const session = new Session(world.id, p.design.name, seed, 'collect', undefined, new IslandSimulation(world))
  const upper = p.world(0, 2, 0), lower = p.world(0, floor + 2, -2)
  for (const collector of [upper, lower]) {
    expect(world.baseAt(...collector)).toBe(Block.WindCollector)
    expect(session.island.fire.sources().find(source => sameCell(source.cell, collector))?.light.windGain).toBeGreaterThan(0)
  }
  const closed = world.baseAt(...gate)
  expect(closed).toBe(Block.StoneGate + (p.rotation + 1) % 2)
  const position = center(p.world(bank * 2, floor + 1, -2))
  expect(bodyClear(position, world.read)).toBe(true)
  session.player.teleport({ position, yaw: -(p.rotation + bank) * Math.PI / 2, pitch: -.55 })
  const interaction = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
  interaction.step({ mine: false, place: true, force: false }, SIMULATION_STEP, gate)
  expect(world.baseAt(...gate)).toBe(toggledGate(closed))
  expect(bodyClear(center(gate), world.read)).toBe(true)
  expect(world.chests.read(p.chests[0].at).count(Item.StormRivet)).toBeGreaterThanOrEqual(2)
})
