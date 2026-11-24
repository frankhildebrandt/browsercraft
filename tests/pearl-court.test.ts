import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { bodyClear } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, sameCell, type Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import pearlCourt from '../src/world/prefabs/island/definitions/expeditions/pearl-court'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { World } from '../src/world/world'

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

test('pearl courts vary basin depth and keep both approaches flooded across layouts', () => {
  const chambers = new Set<number>()
  const depths = new Set<number>()
  const layouts = new Set<string | number | undefined>()
  for (let seed = 0; seed < 24; seed++) {
    const p = new IslandPrefab(pearlCourt, [20, 18, -53], seedHash(`Perlengarten ${seed}`), prefabPalette('flutgarten', pearlCourt, seed),
      () => 15, undefined, seed % 4)
    const depth = Number(p.configuration.get('Beckenstufe'))
    chambers.add(Number(p.configuration.get('Riffkammern')))
    depths.add(depth)
    layouts.add(p.configuration.get('Hofplan'))
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot.some(({ id }) => id === Item.BrinePearl)).toBe(true)
    expect(p.writtenBlock(p.world(0, 1, p.length))).toBe(Block.Water)
    expect(p.writtenBlock(p.world(0, 1, -p.length))).toBe(Block.Water)
    expect(p.writtenBlock(p.world(0, 1 - depth, 0))).toBe(Block.Water)
    expect(p.writtenBlock(p.world(2, 1 - depth, -1))).toBe(Block.PearlClam)
    expect(p.topY).toBeLessThan(p.y + 6)
  }
  expect(chambers).toEqual(new Set([2, 3, 4]))
  expect(depths).toEqual(new Set([1, 2]))
  expect(layouts.size).toBe(3)
})

test('a diver can enter the basin, open a glowing clam and harvest its pearl once', () => {
  const seed = 'flutgarten:Expedition 0~reich'
  const world = new World('pearl-court', seed, [], undefined, true, undefined, 1024, 'oval', 'flutgarten')
  const p = world.terrain.prefabs.find(prefab => prefab.design === pearlCourt)!
  const floor = -Number(p.configuration.get('Beckenstufe'))
  const clam = p.world(2, floor + 1, -1)
  for (let cz = chunkOf(p.minZ); cz <= chunkOf(p.maxZ); cz++) {
    for (let cx = chunkOf(p.minX); cx <= chunkOf(p.maxX); cx++) {
      world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
    }
  }
  const session = new Session(world.id, p.design.name, seed, 'collect', undefined, new IslandSimulation(world))
  const arrival = center(p.world(0, floor + 1.1, 0)), mouth = center(p.world(0, 1.05, p.length))
  const yaw = -p.rotation * Math.PI / 2
  for (const position of [mouth, arrival]) {
    expect(world.submerged(...position)).toBe(true)
    expect(bodyClear(position, world.read)).toBe(true)
  }
  session.player.teleport({ position: mouth, yaw, pitch: 0 })
  const distance = () => Math.hypot(...session.player.pose.position.map((value, axis) => value - arrival[axis]))
  for (let tick = 0; tick < 260 && distance() > .28; tick++) {
    session.player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  expect(distance()).toBeLessThan(.48)
  const exit = center(p.world(0, 1.1, -p.length))
  const toExit = () => Math.hypot(session.player.pose.position[0] - exit[0], session.player.pose.position[2] - exit[2])
  for (let tick = 0; tick < 260 && toExit() > .28; tick++) {
    session.player.step({ forward: 1, strafe: 0, jump: toExit() < 3 && session.player.pose.position[1] < exit[1],
      descend: false, fast: false }, SIMULATION_STEP)
  }
  expect(toExit()).toBeLessThan(.45)
  expect(session.player.pose.position[1]).toBeGreaterThan(p.y + .9)

  const position = center(p.world(2, floor + 1, 1))
  session.player.teleport({ position, yaw, pitch: 0 })
  session.player.pose.pitch = Math.atan2(clam[1] + .29 - session.player.eye[1], 2)
  const interaction = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
  expect(world.baseAt(...clam)).toBe(Block.PearlClam)
  interaction.step({ mine: false, place: true, force: false }, SIMULATION_STEP, clam)
  expect(world.baseAt(...clam)).toBe(Block.OpenPearlClam)
  expect(session.island.fire.sources().find(source => sameCell(source.cell, clam))?.light.particles).toBeDefined()
  for (let tick = 0; tick < 38; tick++) interaction.step({ mine: true, place: false, force: false }, SIMULATION_STEP, clam)
  expect(world.baseAt(...clam)).toBe(Block.Air)
  expect(session.inventory.count(Item.BrinePearl)).toBe(1)
  const [chest] = p.chests
  expect(world.chests.read(chest.at).count(Item.BrinePearl)).toBeGreaterThanOrEqual(2)
})
