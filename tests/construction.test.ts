import { expect, test } from 'vitest'
import { Inventory } from '../src/game/inventory'
import { chestInventory } from '../src/game/chest-storage'
import { Session } from '../src/game/session'
import { InteractionSystem } from '../src/game/interaction'
import { bodyClear } from '../src/game/player'
import { Block } from '../src/world/blocks'
import { doorId, doorKinds, doorStates } from '../src/world/construction'
import { AREA, SURFACE_HEIGHT, cellIndex } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { raycast } from '../src/world/raycast'
import { packBlockDelta, unpackDelta, validPackedDelta } from '../src/world/voxel-delta'
import { makeRecord, parseRecord } from '../src/save/save-record'
import { recipes } from '../src/game/crafting'
import { constructionSurfaces } from '../src/render/materials/construction'
import { paintAll } from '../src/render/materials/surface'
import { decorationSurfaces } from '../src/render/materials/decorations'
import { faceTile } from '../src/world/tiles'
import { meshColumn } from '../src/world/mesher'

test('furniture deltas round-trip above the old ID range and at both vertical extremes', () => {
  for (const y of [-299, 0, 95, 1023]) {
    const index = cellIndex(-17, y, 16)
    for (const id of [Block.Chest, doorKinds[8].id + 15]) {
      const packed = packBlockDelta(index, id)
      expect(unpackDelta(packed)).toEqual({ index, id, kind: 'block' })
      expect(validPackedDelta(packed)).toBe(true)
    }
  }
})

test('a turned leaf has the same footprint in ray selection and player collision', () => {
  const kind = doorKinds[0]
  const read = (id: number) => (x: number, y: number, z: number) =>
    x === 0 && z === 0 && (y === 0 || y === 1) ? id + y * 8 : Block.Air
  expect(doorStates[kind.id + 4]?.open).toBe(true)
  expect(bodyClear([.55, 0, .2], read(kind.id))).toBe(false)
  expect(bodyClear([.55, 0, .2], read(kind.id + 4))).toBe(true)
  expect(raycast([.55, 1.4, 2], [0, 0, -1], read(kind.id + 4))).toBeNull()
  expect(raycast([.05, 1.4, 2], [0, 0, -1], read(kind.id + 4))?.cell).toEqual([0, 1, 0])
})

test('a full chest stack leaves its remainder in the backpack', () => {
  const pack = new Inventory([{ id: Block.Stone, count: 7 }])
  const chest = new Inventory([{ id: Block.Stone, count: 48 }])
  expect(pack.move(0, 0, chest)).toBe(true)
  expect(pack.slots[0]?.count).toBe(5)
  expect(chest.slots[0]?.count).toBe(50)
  expect(pack.move(0, 0, chest)).toBe(false)
})

test('a falling chest retains its contents and restores them with the world', () => {
  const chest: Vec3 = [1, 200, 1]
  const landed: Vec3 = [1, 199, 1]
  const session = new Session('test', 'Test', 'Kiesel', 'collect')
  const load = (realm: Session) => realm.world.acceptData(0, 0, realm.world.request(0, 0).revision, realm.world.terrain.generate(0, 0))
  load(session)
  expect(session.world.set(...chest, Block.Chest)).toBe(true)
  const contents = chestInventory()
  contents.add(Block.Stone, 12)
  expect(session.world.chests.write(chest, contents)).toBe(true)
  expect(session.world.set(...chest, Block.Air)).toBe(false)
  expect(session.world.dropBlock(chest, landed)).toBe(true)
  const record = makeRecord(session.snapshot(), 1)
  expect(() => parseRecord({ ...record, deltas: new Float64Array() }, 'test')).toThrow(/beschädigt/)
  const restored = new Session('test', 'Test', 'Kiesel', 'collect', parseRecord(record, 'test'))
  load(restored)
  expect(restored.world.read(...landed)).toBe(Block.Chest)
  expect(restored.world.chests.read(landed).count(Block.Stone)).toBe(12)
  expect(restored.world.chests.read(chest).count(Block.Stone)).toBe(0)
})

test('a door needs both cells and mining the top returns just one item', () => {
  const session = new Session('test', 'Test', 'Kiesel', 'collect')
  const { world, player, inventory } = session
  for (const z of [-1, 0]) world.acceptData(0, z, world.request(0, z).revision, new Uint16Array(SURFACE_HEIGHT * AREA))
  player.teleport({ position: [.5, 30, 2.5], yaw: 0, pitch: 0 })
  world.set(0, 31, -1, Block.Stone)
  world.set(0, 32, 0, Block.Stone)
  const item = doorKinds[1].id
  inventory.add(item, 2)
  const notices: string[] = []
  const system = new InteractionSystem(session, {
    changed() {}, fireChanged() {}, useStation() {}, notice(message) { notices.push(message) },
  })
  const use = { mine: false, place: true, force: false }
  system.step(use, .25)
  expect(notices.at(-1)).toMatch(/zwei Zellen übereinander/)
  expect(inventory.count(item)).toBe(2)
  world.set(0, 32, 0, Block.Air)
  system.step(use, .25)
  expect(world.read(0, 31, 0)).toBe(doorId(doorKinds[1], 2))
  expect(world.read(0, 32, 0)).toBe(doorId(doorKinds[1], 2, false, true))
  expect(inventory.count(item)).toBe(1)
  system.step({ ...use, interact: true }, .25)
  expect(world.read(0, 31, 0)).toBe(doorId(doorKinds[1], 2, true))
  world.set(0, 31, -1, Block.Air)
  world.set(0, 31, -2, Block.Stone)
  system.step({ ...use, interact: false }, .25)
  expect(world.read(0, 31, -1)).toBe(Block.Air)
  player.teleport({ position: [.94, 31, 2.5], yaw: 0, pitch: 0 })
  system.step({ mine: true, place: false, force: false }, 1)
  expect(world.read(0, 31, 0)).toBe(Block.Air)
  expect(world.read(0, 32, 0)).toBe(Block.Air)
  expect(inventory.count(item)).toBe(2)
})

test('a door falls as a pair across section boundaries', () => {
  const session = new Session('test', 'Test', 'Kiesel', 'free')
  const { world } = session
  world.acceptData(0, 0, world.request(0, 0).revision, new Uint16Array(SURFACE_HEIGHT * AREA))
  const id = doorId(doorKinds[2], 1, true)
  world.set(1, 32, 2, id)
  world.set(1, 33, 2, id + 8)
  world.set(1, 30, 2, Block.Stone)
  expect(world.gravity.advance(.1)).toBe(true)
  expect([31, 32, 33].map(y => world.read(1, y, 2))).toEqual([id, id + 8, Block.Air])
  expect(session.fire.light([1, 32, 2])).toBe(true)
  session.fire.advance(15)
  expect([31, 32].map(y => world.read(1, y, 2))).toEqual([Block.Air, Block.Air])
})

test('construction catalog entries resolve to atlas surfaces and workshop recipes', () => {
  const surfaces = paintAll({ ...constructionSurfaces(), ...decorationSurfaces() })
  for (const { id } of [...doorKinds, { id: Block.Chest }]) {
    expect(recipes.some(recipe => recipe.station === 'bench' && recipe.result.id === id)).toBe(true)
    expect(surfaces[faceTile(id, 0)].colors[3]).toBe(255)
  }
  const data = new Uint16Array(SURFACE_HEIGHT * AREA)
  data[0] = doorKinds[0].id
  const positions = meshColumn(data, [])[0].land!.positions
  expect(Math.max(...positions.filter((_, i) => i % 3 === 2))).toBeCloseTo(.14)
})
