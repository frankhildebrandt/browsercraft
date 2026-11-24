import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController, bodyClear } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import { WATERLINE } from '../src/world/ocean'
import signalStation from '../src/world/prefabs/island/definitions/shore/landmarks/lotsenhaus'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { World } from '../src/world/world'

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

test('coastal signal stations vary their rooms and allow every flight up to the roof gallery', () => {
  const sizes = new Set<number>()
  const wings = new Set<number>()
  const rooms = new Set<number>()
  for (let seed = 0; seed < 24; seed++) {
    const palette = prefabPalette('suedsee', signalStation, seed)
    const p = new IslandPrefab(signalStation, [18, 54, -31], seedHash(`Laternenmeer ${seed}`), palette, () => 51, undefined, seed % 4)
    const floors = Number(p.configuration.get('Turmgeschosse'))
    const tower = Number(p.configuration.get('Turmachse'))
    sizes.add(floors)
    wings.add(tower)
    rooms.add(Number(p.configuration.get('Wachträume')))
    expect(floors).toBeGreaterThanOrEqual(2)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot.length).toBeGreaterThan(0)
    expect(p.accessPoints).toHaveLength(1)
    const read = (x: number, y: number, z: number) => p.writtenBlock([x, y, z]) ?? (y <= 51 ? Block.Stone : Block.Air)
    for (let level = 0; level < floors; level++) {
      const x = tower + (level % 2 === 0 ? 2 : 1)
      const start = center(p.world(x, level * 4 + 1, -4))
      const player = new PlayerController({ position: start, yaw: Math.PI - p.rotation * Math.PI / 2, pitch: 0 }, read)
      const top = p.y + (level + 1) * 4 + .96
      expect(bodyClear(start, read)).toBe(true)
      for (let tick = 0; tick < 140 && player.pose.position[1] < top; tick++) {
        player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, 1 / 60)
      }
      expect(player.pose.position[1], `seed ${seed}, floor ${level + 1}`).toBeGreaterThanOrEqual(top)
    }
  }
  expect(sizes).toEqual(new Set([2, 3, 4]))
  expect(wings).toEqual(new Set([-5, 5]))
  expect(rooms).toEqual(new Set([2, 3]))
})

test('the signal lens of a generated coastal landmark can be lit and extinguished from its balcony', () => {
  const seed = 'suedsee:Küstenfeuer 16~reich'
  const world = new World('coast', seed, [], undefined, true, undefined, 1024, 'oval', 'suedsee')
  const p = world.terrain.prefabs.find(prefab => prefab.design === signalStation)!
  expect(p.configuration.get('Zugang')).toBe('Ausgeschilderter Weg vom Bootssteg')
  expect(Array.from({ length: 40 }, (_, i) => p.world(0, 0, p.length + i + 1)).some(([x, , z]) =>
    world.terrain.waterlineAt(x, z) === WATERLINE && world.terrain.surface(x, z) < WATERLINE)).toBe(true)
  const tower = Number(p.configuration.get('Turmachse'))
  const height = Number(p.configuration.get('Signalhöhe'))
  const lens = p.world(tower, height, -1)
  for (let cz = chunkOf(p.minZ); cz <= chunkOf(p.maxZ); cz++) {
    for (let cx = chunkOf(p.minX); cx <= chunkOf(p.maxX); cx++) {
      world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
    }
  }
  const session = new Session(world.id, p.design.name, seed, 'collect', undefined, new IslandSimulation(world))
  const position = center(p.world(tower, height - 1, 1))
  expect(bodyClear(position, world.read)).toBe(true)
  expect(world.baseAt(...lens)).toBe(Block.LitCoastLens)
  session.player.teleport({ position, yaw: -p.rotation * Math.PI / 2, pitch: -.05 })
  const interaction = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
  const signal = () => session.island.fire.sources().find(source => source.cell.every((value, axis) => value === lens[axis]))
  interaction.step({ mine: false, place: true, force: false }, SIMULATION_STEP, lens)
  expect(world.baseAt(...lens)).toBe(Block.CoastLens)
  expect(signal()).toBeUndefined()
  expect(world.snapshot()).toHaveLength(1)
  interaction.reset()
  interaction.step({ mine: false, place: true, force: false }, SIMULATION_STEP, lens)
  expect(world.baseAt(...lens)).toBe(Block.LitCoastLens)
  expect(signal()?.light.particles?.color[0]).toBeGreaterThan(1)
  expect(world.chests.read(p.chests[0].at).count(Block.CoastLens)).toBe(1)
})
