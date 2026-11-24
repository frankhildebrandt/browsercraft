import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { bodyClear } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import garden from '../src/world/prefabs/island/definitions/grauweite/spring-garden'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { waterStrength } from '../src/world/water-level'
import { World } from '../src/world/world'

test('spring gardens vary their terraces and pavilions and contain the flow upstream of the valve', () => {
  const terraces = new Set<number>()
  const pavilions = new Set<number>()
  const layouts = new Set<string | number | undefined>()
  for (let seed = 0; seed < 24; seed++) {
    const p = new IslandPrefab(garden, [25, 58, -17], seedHash(`Quellachsen ${seed}`), prefabPalette('grauweite', garden, seed),
      () => 55, undefined, seed % 4)
    const rise = Number(p.configuration.get('Terrassenstufen'))
    const valve = -p.length + 3
    terraces.add(rise)
    pavilions.add(Number(p.configuration.get('Pavillons')))
    layouts.add(p.configuration.get('Gartenplan'))
    expect(p.writtenBlock(p.world(0, rise, valve))).toBe(Block.SpringValve)
    expect(p.writtenBlock(p.world(0, rise, valve - 1))).toBe(Block.Water)
    expect(p.writtenBlock(p.world(0, 0, 1))).toBe(Block.Air)
    expect(p.writtenBlock(p.world(0, -1, 1))).toBe(Block.BasinMosaic)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot.length).toBeGreaterThan(1)
  }
  expect(terraces).toEqual(new Set([1, 2]))
  expect(pavilions).toEqual(new Set([2, 3, 4]))
  expect(layouts.size).toBe(3)
})

test('opening the Quellgarten valve fills the lower pool and keeps the planted terraces dry', () => {
  const seed = 'grauweite:Windbecken 0~reich'
  const world = new World('garden', seed, [], undefined, true, undefined, 512, 'oval', 'grauweite')
  const p = world.terrain.prefabs.find(prefab => prefab.design === garden)!
  const rise = Number(p.configuration.get('Terrassenstufen'))
  const gate = -p.length + 3
  const valve = p.world(0, rise, gate), pool = p.world(0, 0, 1)
  for (let cz = chunkOf(p.minZ); cz <= chunkOf(p.maxZ); cz++) {
    for (let cx = chunkOf(p.minX); cx <= chunkOf(p.maxX); cx++) {
      world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
    }
  }
  for (let tick = 0; tick < 12; tick++) world.water.advance(1 / 15)
  expect(world.baseAt(...valve)).toBe(Block.SpringValve)
  expect(waterStrength(world.voxelAt(...pool))).toBe(0)
  const session = new Session(world.id, p.design.name, seed, 'collect', undefined, new IslandSimulation(world))
  const [x, y, z] = p.world(0, rise, gate + 1)
  const position: Vec3 = [x + .5, y, z + .5]
  expect(bodyClear(position, world.read)).toBe(true)
  session.player.teleport({ position, yaw: -p.rotation * Math.PI / 2, pitch: -1.12 })
  const interaction = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
  interaction.step({ mine: false, place: true, force: false }, SIMULATION_STEP, valve)
  expect(world.baseAt(...valve)).toBe(Block.Air)
  for (let tick = 0; tick < 120; tick++) world.water.advance(1 / 15)
  expect(waterStrength(world.voxelAt(...pool))).toBeGreaterThan(0)
  for (const side of [-1, 1]) expect(waterStrength(world.voxelAt(...p.world(side * 4, 1, 1)))).toBe(0)
  const [chest] = p.chests
  expect(world.chests.read(chest.at).count(Item.ThornPear)).toBeGreaterThanOrEqual(3)
})
