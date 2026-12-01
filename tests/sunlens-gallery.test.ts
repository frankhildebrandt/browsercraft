import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { bodyClear } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, sameCell, type Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import gallery from '../src/world/prefabs/island/definitions/expeditions/sunlens-gallery'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { World } from '../src/world/world'

test('sunlens galleries choose varied chamber plans and keep their two-part light lock on the vault threshold', () => {
  const chambers = new Set<number>()
  const glass = new Set<string | number | undefined>()
  const ages = new Set<string | number | undefined>()
  for (let seed = 0; seed < 24; seed++) {
    const p = new IslandPrefab(gallery, [43, 78, -24], seedHash(`Sonnenkammer ${seed}`), prefabPalette('sonnengeoden', gallery, seed),
      () => 76, undefined, seed % 4)
    chambers.add(Number(p.configuration.get('Kristallkammern')))
    glass.add(p.configuration.get('Glasfarbe'))
    ages.add(p.configuration.get('Erhaltungszustand'))
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot.length).toBeGreaterThan(0)
    const passage = -p.length + 4
    expect(p.writtenBlock(p.world(0, 1, passage))).toBe(Block.SunstoneBrick)
    expect(p.writtenBlock(p.world(0, 3, passage))).toBe(Block.SolarLock)
    expect(p.writtenBlock(p.world(0, 1, passage - 1))).toBe(Block.Air)
    expect([...p.overview()].some(([, block]) => block === Block.Sunlens)).toBe(true)
  }
  expect(chambers).toEqual(new Set([2, 3, 4]))
  expect(glass.size).toBe(3)
  expect(ages.size).toBe(3)
})

test('the sunlens lock changes both blocks together and waits for a clear, matching passage', () => {
  const seed = 'sonnengeoden:Expedition 0~reich'
  const world = new World('sunlens-gallery', seed, [], undefined, true, undefined, 1024, 'oval', 'sonnengeoden')
  const p = world.terrain.prefabs.find(prefab => prefab.design === gallery)!
  expect([p.x, p.y, p.z, p.rotation]).toEqual([230, 61, 102, 3])
  const passage = -p.length + 4
  const seal = p.world(0, 1, passage), lock = p.world(0, 3, passage)
  for (let cz = chunkOf(p.minZ); cz <= chunkOf(p.maxZ); cz++) {
    for (let cx = chunkOf(p.minX); cx <= chunkOf(p.maxX); cx++) {
      world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
    }
  }
  const session = new Session(world.id, p.design.name, seed, 'collect', undefined, new IslandSimulation(world))
  const [x, y, z] = p.world(0, 1, passage + 2)
  const position: Vec3 = [x + .5, y, z + .5]
  expect(bodyClear(position, world.read)).toBe(true)
  session.player.teleport({ position, yaw: -p.rotation * Math.PI / 2, pitch: .39 })
  let occupied = false
  const interaction = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {},
    occupied: cell => occupied && sameCell(cell, seal) })
  const use = () => {
    interaction.reset()
    interaction.step({ mine: false, place: true, force: false }, SIMULATION_STEP, lock)
  }
  world.set(...seal, Block.Stone)
  use()
  expect(world.baseAt(...seal)).toBe(Block.Stone)
  expect(world.baseAt(...lock)).toBe(Block.SolarLock)
  world.set(...seal, Block.SunstoneBrick)

  const observed: number[][] = []
  world.onBlockChange = () => observed.push([world.baseAt(...lock), world.baseAt(...seal)])
  use()
  expect(observed).toEqual([[Block.LitSolarLock, Block.Air], [Block.LitSolarLock, Block.Air]])
  const saved = world.snapshot()
  expect(saved).toHaveLength(2)
  const restored = new World('restored-sunlens-gallery', seed, saved, undefined, true, undefined, 1024, 'oval', 'sonnengeoden')
  const [cx, cz] = [chunkOf(lock[0]), chunkOf(lock[2])]
  restored.acceptData(cx, cz, restored.request(cx, cz).revision, restored.terrain.generate(cx, cz))
  expect(restored.baseAt(...lock)).toBe(Block.LitSolarLock)
  expect(restored.baseAt(...seal)).toBe(Block.Air)
  expect(session.island.fire.sources().find(source => sameCell(source.cell, lock))?.light.particles?.color).toBeDefined()
  expect(bodyClear([seal[0] + .5, seal[1], seal[2] + .5], world.read)).toBe(true)

  occupied = true
  use()
  expect(observed).toHaveLength(2)
  expect(world.baseAt(...seal)).toBe(Block.Air)
  expect(world.baseAt(...lock)).toBe(Block.LitSolarLock)
  occupied = false
  use()
  expect(observed.slice(2)).toEqual([[Block.SolarLock, Block.SunstoneBrick], [Block.SolarLock, Block.SunstoneBrick]])
  expect(world.snapshot()).toHaveLength(0)
  expect(world.chests.read(p.chests[0].at).count(Item.Sunprism)).toBeGreaterThanOrEqual(2)
})
