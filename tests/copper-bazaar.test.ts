import { expect, test } from 'vitest'
import { craftRecipe, recipes } from '../src/game/crafting'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import bazaar from '../src/world/prefabs/island/definitions/expeditions/copper-bazaar'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { World } from '../src/world/world'

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

test('bazaar seeds vary the roof, street plan and stall count while retaining a through-route', () => {
  const sites = Array.from({ length: 40 }, (_, i) => new IslandPrefab(bazaar, [60, 64, -20],
    seedHash(`Kupfermarkt ${i}`), prefabPalette('kupferarkaden', bazaar, i), () => 62, undefined, i % 4))
  const variants = (key: string) => new Set(sites.map(site => site.configuration.get(key)))
  expect(variants('Ladenkammern')).toEqual(new Set([4, 5, 6, 7, 8]))
  expect(variants('Marktgrundriss').size).toBe(3)
  expect(variants('Kuppelweite')).toEqual(new Set([4, 5]))
  for (const p of sites) {
    expect(p.accessPoints).toHaveLength(2)
    expect(p.chests).toHaveLength(2)
    expect(p.topY - p.y).toBeGreaterThanOrEqual(9)
    const at = (height: number, z: number) => p.writtenBlock(p.world(0, height, z))
    for (let z = -p.length; z <= p.length; z++) {
      expect(at(0, z)).toBe(Block.TideMosaic)
      expect(at(1, z)).toBe(Block.Air)
      expect(at(2, z)).toBe(Block.Air)
    }
  }
})

test('the barter scale exchanges copper only while it is reachable on the generated island', () => {
  const seed = 'kupferarkaden:Expedition 0~reich'
  const world = new World('bazaar', seed, [], undefined, true, undefined, 1024, 'oval', 'kupferarkaden')
  const site = world.terrain.prefabs.find(p => p.design === bazaar)!
  expect(site).toBeDefined()
  for (let cz = chunkOf(site.minZ); cz <= chunkOf(site.maxZ); cz++) for (let cx = chunkOf(site.minX); cx <= chunkOf(site.maxX); cx++) {
    world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
  }
  const scale = site.world(2, 1, 0)
  const session = new Session(world.id, bazaar.name, seed, 'collect', undefined, new IslandSimulation(world))
  session.player.teleport({ position: center(site.world(2, 1, 2)), yaw: -site.rotation * Math.PI / 2, pitch: -.5 })
  const interaction = new InteractionSystem(session, { notice: () => {}, useStation: cell => { session.station = cell },
    changed: () => {}, fireChanged: () => {} })
  expect(world.baseAt(...scale)).toBe(Block.MarketScale)
  interaction.step({ mine: false, place: true, force: false }, SIMULATION_STEP, scale)
  expect(session.activeStation).toBe('market')
  const offer = recipes.find(recipe => recipe.station === 'market' && recipe.result.id === Block.CanvasOchre)!
  expect(site.chests.some(({ at }) => world.chests.read(at).count(Item.CopperIngot) >= 2)).toBe(true)
  expect(session.inventory.add(Item.CopperIngot, 2)).toBe(true)
  expect(craftRecipe(session.inventory, offer, 2, session.activeStation)).toBeTruthy()
  expect(craftRecipe(session.inventory, offer, 1, session.activeStation)).toBe('')
  expect(session.inventory.count(Block.CanvasOchre)).toBe(6)
  expect(session.inventory.count(Item.CopperIngot)).toBe(0)
  session.player.teleport({ position: center(site.world(0, 1, site.length)), yaw: 0, pitch: 0 })
  expect(session.activeStation).toBeUndefined()
  expect(craftRecipe(session.inventory, offer, 1, session.activeStation)).toContain('Handelswaage')

  const exit = center(site.world(0, 1, -site.length))
  const distance = () => Math.hypot(session.player.pose.position[0] - exit[0], session.player.pose.position[2] - exit[2])
  session.player.pose.yaw = -site.rotation * Math.PI / 2
  for (let tick = 0; tick < 480 && distance() > .25; tick++) {
    session.player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  expect(distance()).toBeLessThan(.45)
})
