import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController, bodyClear } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import crownFort from '../src/world/prefabs/island/definitions/kronenfall/crown-fort'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { World } from '../src/world/world'

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

test('the Crown Fort seeds vary furnished wings and connect the gate court to both curtain walks', () => {
  const rooms = new Set<number>()
  const roofs = new Set<string | number | undefined>()
  const ages = new Set<string | number | undefined>()
  for (let seed = 0; seed < 24; seed++) {
    const p = new IslandPrefab(crownFort, [11, 68, -33], seedHash(`Dornhof ${seed}`), prefabPalette('kronenfall', crownFort, seed),
      () => 65, undefined, seed % 4)
    const wall = Number(p.configuration.get('Ringmauer'))
    rooms.add(Number(p.configuration.get('Hofräume')))
    roofs.add(p.configuration.get('Saalzustand'))
    ages.add(p.configuration.get('Baualter'))
    expect(p.chests).toHaveLength(2)
    expect(p.chests.every(({ loot }) => loot.length > 0)).toBe(true)
    const read = (x: number, y: number, z: number) => p.writtenBlock([x, y, z]) ?? (y <= 65 ? Block.Stone : Block.Air)
    for (let x = -p.width + 1; x < p.width; x++) {
      expect(read(...p.world(x, wall, -p.length + 1))).toBe(Block.CrownPaving)
      expect(bodyClear(center(p.world(x, wall + 1, -p.length + 1)), read), `seed ${seed}, rear at ${x}`).toBe(true)
    }
    for (const sign of [-1, 1]) {
      const x = sign * (p.width - 1)
      const start = center(p.world(x, 1, p.length - 1))
      expect(bodyClear(start, read)).toBe(true)
      const controller = new PlayerController({ position: start, yaw: -p.rotation * Math.PI / 2, pitch: 0 }, read)
      const target = center(p.world(x, wall + 1, p.length - wall - 2))
      const distance = () => Math.hypot(...controller.pose.position.map((value, axis) => value - target[axis]))
      for (let tick = 0; tick < 220 && distance() > .3; tick++) {
        controller.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, 1 / 60)
      }
      expect(distance(), `seed ${seed}, side ${sign}`).toBeLessThan(.48)
    }
  }
  expect(rooms).toEqual(new Set([3, 4, 5, 6]))
  expect(roofs.size).toBe(3)
  expect(ages.size).toBe(3)
})

test('opening the ward on the generated Crown Fort gives access to its stocked treasury', () => {
  const seed = 'kronenfall:Dornmark 0~reich'
  const world = new World('crown-fort', seed, [], undefined, true, undefined, 768, 'oval', 'kronenfall')
  const p = world.terrain.prefabs.find(prefab => prefab.design === crownFort)!
  const z = -p.length + 5
  const bank = p.configuration.get('Wappenkammer') === 'Linker Flügel' ? -1 : 1
  const seal = p.world(bank * (p.width - 7), 1, z)
  for (let cz = chunkOf(p.minZ); cz <= chunkOf(p.maxZ); cz++) {
    for (let cx = chunkOf(p.minX); cx <= chunkOf(p.maxX); cx++) {
      world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
    }
  }
  expect(world.baseAt(...seal)).toBe(Block.BrambleSeal)
  expect(bodyClear(center(seal), world.read)).toBe(false)
  const session = new Session(world.id, p.design.name, seed, 'collect', undefined, new IslandSimulation(world))
  const position = center(p.world(bank * (p.width - 8), 1, z))
  expect(bodyClear(position, world.read)).toBe(true)
  session.player.teleport({ position, yaw: -(p.rotation + bank) * Math.PI / 2, pitch: -1.11 })
  const interaction = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
  const lights = () => session.island.fire.sources().some(({ cell }) => cell.every((coordinate, axis) => coordinate === seal[axis]))
  expect(lights()).toBe(true)
  interaction.step({ mine: false, place: true, force: false }, SIMULATION_STEP, seal)
  expect(world.baseAt(...seal)).toBe(Block.Air)
  expect(lights()).toBe(false)
  expect(bodyClear(center(seal), world.read)).toBe(true)
  const [chest] = p.chests
  expect(world.chests.read(chest.at).count(Item.GoldIngot)).toBeGreaterThanOrEqual(2)
})
