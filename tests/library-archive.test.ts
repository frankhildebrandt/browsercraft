import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { bodyClear } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { doorStates } from '../src/world/construction'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import library from '../src/world/prefabs/island/definitions/urban/buildings/stadtbibliothek'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { faceTile } from '../src/world/tiles'
import { World } from '../src/world/world'

test('the city library varies its open reading hall and pairs the working concealed shelf across two blocks', () => {
  const rooms = new Set<number>()
  const shelves = new Set<number>()
  const galleries = new Set<number>()
  for (let seed = 0; seed < 24; seed++) {
    const p = new IslandPrefab(library, [30, 44, -18], seedHash(`Lesegalerie ${seed}`), prefabPalette('urban', library, seed),
      () => 41, undefined, seed % 4)
    rooms.add(Number(p.configuration.get('Archivkammern')))
    galleries.add(Number(p.configuration.get('Lichtraumbreite')))
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot.length).toBeGreaterThan(0)
    expect(p.writtenBlock(p.world(0, 5, 2))).toBe(Block.Air)
    expect(p.writtenBlock(p.world(-p.width + 2, 5, 2))).not.toBe(Block.Air)
    const z = -p.length + 5
    const x = [-2, 0, 2].find(x => doorStates[p.writtenBlock(p.world(x, 1, z)) ?? Block.Air]?.kind.id === Block.ArchiveShelf)
    expect(x).toBeDefined()
    shelves.add(x!)
    const cell = p.world(x!, 1, z)
    const [wx, y, wz] = cell
    const read = (x: number, y: number, z: number) => p.writtenBlock([x, y, z]) ?? Block.Air
    const lower = doorStates[read(...cell)]!
    const upper = doorStates[read(wx, y + 1, wz)]!
    expect(lower).toMatchObject({ upper: false, open: false })
    expect(upper).toMatchObject({ kind: lower.kind, facing: lower.facing, upper: true, open: false })
    const open = (x: number, y: number, z: number) => x === wx && z === wz && (y === cell[1] || y === cell[1] + 1)
      ? lower.kind.stateId(lower.facing, true, y > cell[1]) : read(x, y, z)
    const [a, b] = lower.box
    const position: Vec3 = [wx + (a[0] + b[0]) / 2, y, wz + (a[2] + b[2]) / 2]
    expect(bodyClear(position, read)).toBe(false)
    expect(bodyClear(position, open)).toBe(true)
  }
  expect(rooms).toEqual(new Set([1, 2, 3]))
  expect(shelves).toEqual(new Set([-2, 0, 2]))
  expect(galleries).toEqual(new Set([5, 7]))
})

test('the concealed shelf opens as a paired door in town and reveals the stocked archive', () => {
  const seed = 'urban:Quartier 0~normal'
  const world = new World('library', seed, [], undefined, true, undefined, 512, 'square', 'urban')
  const p = world.terrain.prefabs.find(prefab => prefab.design === library)!
  const z = -p.length + 5
  const entry = [-2, 0, 2].find(x => doorStates[p.writtenBlock(p.world(x, 1, z)) ?? Block.Air]?.kind.id === Block.ArchiveShelf)!
  const cell = p.world(entry, 1, z)
  for (let cz = chunkOf(p.minZ); cz <= chunkOf(p.maxZ); cz++) {
    for (let cx = chunkOf(p.minX); cx <= chunkOf(p.maxX); cx++) {
      world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
    }
  }
  const next = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, z)
    return [wx + .5, wy, wz + .5]
  }
  expect(faceTile(world.baseAt(...cell), 0)).toBe(faceTile(Block.Bookcase, 0))
  const session = new Session(world.id, p.design.name, seed, 'collect', undefined, new IslandSimulation(world))
  session.player.teleport({ position: next(entry, 1, z + 2), yaw: -p.rotation * Math.PI / 2, pitch: -.55 })
  const interaction = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
  interaction.step({ mine: false, place: true, force: false }, SIMULATION_STEP, cell)
  expect(doorStates[world.baseAt(...cell)]?.open).toBe(true)
  expect(doorStates[world.baseAt(...p.world(entry, 2, z))]).toMatchObject({ open: true, upper: true })
  expect(world.snapshot()).toHaveLength(2)

  const target = next(entry, 1, z - 1)
  const distance = () => Math.hypot(...session.player.pose.position.map((coordinate, axis) => coordinate - target[axis]))
  for (let tick = 0; tick < 110 && distance() > .25; tick++) {
    session.player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  expect(distance()).toBeLessThan(.4)
  const [chest] = p.chests
  expect(world.chests.read(chest.at).count(Block.CompassMosaic)).toBe(1)
})
