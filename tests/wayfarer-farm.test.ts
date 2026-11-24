import { expect, test } from 'vitest'
import { craftRecipe, recipes } from '../src/game/crafting'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController } from '../src/game/player'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { cellIndex, chunkOf, type Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import farm from '../src/world/prefabs/island/definitions/expeditions/wayfarer-farm'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { World } from '../src/world/world'

const forward = { forward: 1, strafe: 0, jump: false, descend: false, fast: false }
const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

function walk(player: PlayerController, target: Vec3) {
  const distance = () => Math.hypot(target[0] - player.pose.position[0], target[2] - player.pose.position[2])
  player.pose.yaw = Math.atan2(player.pose.position[0] - target[0], player.pose.position[2] - target[2])
  for (let tick = 0; tick < 180 && distance() > .24; tick++) player.step(forward, SIMULATION_STEP)
  expect(distance()).toBeLessThan(.4)
  expect(player.pose.position[1]).toBeCloseTo(target[1], 0)
}

test('Hafermark farm seeds change layout, room count and climbable mill storeys', () => {
  const sites = Array.from({ length: 32 }, (_, i) => new IslandPrefab(farm, [15, 55, 20], seedHash(`Kornhof ${i}`),
    prefabPalette('hafermark', farm, i), () => 54, undefined, i % 4))
  expect(new Set(sites.map(site => site.configuration.get('Hofräume')))).toEqual(new Set([2, 3, 4]))
  expect(new Set(sites.map(site => site.configuration.get('Mühlengeschosse')))).toEqual(new Set([2, 3, 4]))
  expect(new Set(sites.map(site => site.configuration.get('Hofplan'))).size).toBe(3)
  for (const site of sites) {
    const millX = Number(site.configuration.get('Mühlenachse'))
    const millZ = 4 - site.length
    const floors = Number(site.configuration.get('Mühlengeschosse'))
    const map = new Map([...site.overview()].map(([at, block]) => [cellIndex(...at), block]))
    const read = (x: number, y: number, z: number) => map.get(cellIndex(x, y, z)) ?? (y < site.y ? Block.Stone : Block.Air)
    const at = (x: number, y: number, z: number) => center(site.world(x + millX, y, z + millZ))
    const player = new PlayerController({ position: at(0, 1, 5), yaw: 0, pitch: 0 }, read)
    walk(player, at(0, 1, 2))
    for (let floor = 0; floor < floors - 1; floor++) {
      const x = floor % 2 === 0 ? 2 : 1
      walk(player, at(x, floor * 4 + 1, -3))
      walk(player, at(x, floor * 4 + 5, 2))
      if (floor < floors - 2) {
        walk(player, at(0, floor * 4 + 5, 2))
        walk(player, at(0, floor * 4 + 5, -3))
      }
    }
    expect(site.chests).toHaveLength(2)
  }
})

test('the generated mill grinds harvested grain through the normal crafting interaction', () => {
  const seed = 'hafermark:Expedition 0~reich'
  const world = new World('mill', seed, [], undefined, true, undefined, 1024, 'oval', 'hafermark')
  const site = world.terrain.prefabs.find(prefab => prefab.design === farm)!
  expect(site).toBeDefined()
  const millX = Number(site.configuration.get('Mühlenachse')), millZ = 4 - site.length
  const stone = site.world(millX - 2, 5, millZ - 1)
  for (let cz = chunkOf(site.minZ); cz <= chunkOf(site.maxZ); cz++) for (let cx = chunkOf(site.minX); cx <= chunkOf(site.maxX); cx++) {
    world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
  }
  const session = new Session(world.id, farm.name, seed, 'collect', undefined, new IslandSimulation(world))
  session.player.teleport({ position: center(site.world(millX - 2, 5, millZ + 1)), yaw: -site.rotation * Math.PI / 2, pitch: -.55 })
  const interaction = new InteractionSystem(session, { notice: () => {}, useStation: cell => { session.station = cell },
    changed: () => {}, fireChanged: () => {} })
  expect(world.baseAt(...stone)).toBe(Block.Millstone)
  interaction.step({ mine: false, place: true, force: false }, SIMULATION_STEP, stone)
  expect(session.activeStation).toBe('mill')
  const flour = recipes.find(recipe => recipe.result.id === Item.WindgrainFlour)!
  const loaf = recipes.find(recipe => recipe.result.id === Block.WindgrainLoaf)!
  expect(session.inventory.add(Item.Windgrain, 3)).toBe(true)
  expect(craftRecipe(session.inventory, flour, 1, 'bench')).toContain('Mahlstein')
  expect(craftRecipe(session.inventory, flour, 1, session.activeStation)).toBe('')
  expect(session.inventory.count(Item.Windgrain)).toBe(0)
  expect(session.inventory.add(Block.Coal, 1)).toBe(true)
  expect(craftRecipe(session.inventory, loaf, 1, 'furnace')).toBe('')
  expect(session.inventory.count(Block.WindgrainLoaf)).toBe(1)
  expect(site.chests.some(({ at }) => world.chests.read(at).count(Item.Windgrain) > 0)).toBe(true)
})
