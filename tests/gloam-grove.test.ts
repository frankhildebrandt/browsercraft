import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, sameCell, type Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import grove from '../src/world/prefabs/island/definitions/expeditions/gloam-grove'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { faceTile } from '../src/world/tiles'
import { World } from '../src/world/world'

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

test('grove seeds split the covered glades and point the guide toward the chosen bank', () => {
  const variants = Array.from({ length: 32 }, (_, i) => new IslandPrefab(grove, [70, 59, 31],
    seedHash(`Sporenpfad ${i}`), prefabPalette('daemmerhain', grove, i), () => 58, undefined, i % 4))
  const values = (key: string) => new Set(variants.map(p => p.configuration.get(key)))
  expect(values('Hainräume')).toEqual(new Set([2, 3, 4]))
  expect(values('Wurzelplan').size).toBe(3)
  expect(values('Sporenrichtung')).toEqual(new Set([-1, 1]))
  for (const p of variants) {
    const bank = Number(p.configuration.get('Sporenrichtung'))
    const direction = (p.rotation + (bank > 0 ? 3 : 1)) % 4
    expect(p.writtenBlock(p.world(0, 1, 1))).toBe(Block.GroveGuide + direction)
    expect(p.chests).toHaveLength(2)
    expect(p.writtenBlock(p.world(bank * 3, 1, 1))).toBe(Block.Air)
  }
  for (let direction = 0; direction < 4; direction++) {
    const id = Block.GroveGuide + direction
    expect(blocks[Block.GroveGuide].placementState(direction)).toBe(id)
    expect(blocks[id].useReplacement).toBe(id + 4)
    expect(blocks[id + 4].useReplacement).toBe(id)
    expect(blocks[id + 4].drop).toBe(Block.GroveGuide)
    expect(faceTile(id + 4, 0)).toBe(faceTile(Block.GroveGuide, 0))
  }
})

test('using a guide sends a reversible trail of particles to the grove cache', () => {
  const seed = 'daemmerhain:Expedition 3~reich'
  const world = new World('gloam-grove', seed, [], undefined, true, undefined, 1024, 'oval', 'daemmerhain')
  const p = world.terrain.prefabs.find(prefab => prefab.design === grove)!
  expect(p).toBeDefined()
  for (let cz = chunkOf(p.minZ); cz <= chunkOf(p.maxZ); cz++) for (let cx = chunkOf(p.minX); cx <= chunkOf(p.maxX); cx++) {
    world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
  }
  const guide = p.world(0, 1, 1), initial = world.baseAt(...guide)
  const session = new Session(world.id, grove.name, seed, 'collect', undefined, new IslandSimulation(world))
  session.player.teleport({ position: center(p.world(0, 1, 3)), yaw: -p.rotation * Math.PI / 2, pitch: -.45 })
  const interaction = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
  const use = () => interaction.step({ mine: false, place: true, interact: true, force: false }, .25, guide)
  expect(initial).toBeGreaterThanOrEqual(Block.GroveGuide)
  use()
  expect(world.baseAt(...guide)).toBe(initial + 4)
  const particles = session.island.fire.sources().find(source => sameCell(source.cell, guide))?.light.particles
  expect(particles?.motion).toBe('trail')
  if (particles?.motion !== 'trail') throw new Error('The guide has no directional particles')
  const bank = Number(p.configuration.get('Sporenrichtung'))
  const [x, , z] = p.world(bank, 1, 1)
  expect(Math.cos(particles.heading)).toBeCloseTo(x - guide[0], 5)
  expect(Math.sin(particles.heading)).toBeCloseTo(z - guide[2], 5)
  use()
  expect(world.baseAt(...guide)).toBe(initial)
  expect(session.island.fire.sources().some(source => sameCell(source.cell, guide))).toBe(false)
  expect(p.chests.every(({ at }) => world.chests.hasItems(at))).toBe(true)

  const lane = bank * (p.width - 6), treasure = Number(p.configuration.get('Saatkammerzeile'))
  for (const [x, z] of [[0, 2], [lane, 2], [lane, treasure], [bank * (p.width - 3), treasure]]) {
    const [wx, , wz] = center(p.world(x, 1, z))
    const distance = () => Math.hypot(wx - session.player.pose.position[0], wz - session.player.pose.position[2])
    session.player.pose.yaw = Math.atan2(session.player.pose.position[0] - wx, session.player.pose.position[2] - wz)
    for (let tick = 0; tick < 160 && distance() > .25; tick++) {
      session.player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
    }
    expect(distance()).toBeLessThan(.42)
  }
})
