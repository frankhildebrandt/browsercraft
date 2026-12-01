import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { craftRecipe, recipes, stationFor } from '../src/game/crafting'
import { InteractionSystem } from '../src/game/interaction'
import { Inventory, INVENTORY_SIZE } from '../src/game/inventory'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { Terrain } from '../src/world/terrain'
import { World } from '../src/world/world'

const id = 'winterlande-aurora-weavery'

test('the weavery belongs to the Winterlande regional pool and leaves the original survey sites in place', () => {
  const designs = islandPrefabCatalog.regionalFor('winterlande').filter(design => design.id === id)
  expect(designs).toHaveLength(1)
  expect(islandPrefabCatalog.forSite('field')).not.toContain(designs[0])
  const survey = new Terrain('winterlande:Fundfahrt 0~reich', undefined, 768, 'oval')
  const old = survey.prefabs.filter(p => p.design.id.startsWith('regional-winterlande-'))
  expect(old.map(p => [p.design.name, p.x, p.y, p.z])).toEqual([
    ['Tauwetterhütte', -129, 47, 14], ['Polarsternwacht', -14, 75, -94],
  ])
})

test('sparse islands keep their single discovery and untouched islands stay empty', () => {
  const sparse = new Terrain('winterlande:Schneespur~vereinzelt', undefined, 768, 'oval')
  expect(sparse.prefabs.map(p => [p.design.name, p.x, p.y, p.z])).toEqual([['Tauwetterhütte', -116, 55, -11]])
  const wild = new Terrain('winterlande:Schneespur~wild', undefined, 768, 'oval')
  expect(wild.prefabs).toHaveLength(0)
})

test('only the weighted loom weaves linen and crystal into two placeable guide bands', () => {
  const pattern = recipes.find(recipe => recipe.result.id === Block.AuroraBand)!
  expect(pattern).toBeDefined()
  const inventory = new Inventory()
  inventory.add(Block.CanvasLinen, 2)
  inventory.add(Item.Crystal, 1)
  expect(craftRecipe(inventory, pattern, 1, 'bench')).toContain('Webstuhl')
  expect(craftRecipe(inventory, pattern, 1, stationFor(Block.WeightedWarp))).toBe('')
  expect(inventory.count(Block.AuroraBand)).toBe(2)
  expect(inventory.count(Block.CanvasLinen)).toBe(0)
  expect(inventory.count(Item.Crystal)).toBe(0)
})

/** Walk from the trail entrance into the working aisle using normal player collision. */
function walkTo(session: Session, target: Vec3) {
  const { player } = session
  const gap = () => Math.hypot(target[0] - player.pose.position[0], target[2] - player.pose.position[2])
  player.pose.yaw = Math.atan2(player.pose.position[0] - target[0], player.pose.position[2] - target[2])
  for (let tick = 0; tick < 240 && gap() > .15; tick++) {
    player.step({ forward: .8, strafe: 0, jump: false, fast: false, descend: false }, SIMULATION_STEP)
  }
  expect(gap(), `Ziel ${target}, Spieler ${player.pose.position}`).toBeLessThan(.25)
  expect(player.pose.position[1]).toBeCloseTo(target[1], 0)
  player.stopHorizontal()
}

test.each([
  { voyage: 0, anchor: [-71, 41, -113], span: 11, high: 1 },
  { voyage: 2, anchor: [67, 48, 127], span: 9, high: -1 },
])('voyage $voyage has a distinct roof, a walk-in loom and enough supplies to weave on site', ({ voyage, anchor, span, high }) => {
  const seed = `winterlande:Ennas Saum ${voyage}~normal`
  const world = new World('weavery', seed, [], undefined, true, undefined, 768, 'oval')
  const p = world.terrain.prefabs.find(prefab => prefab.design.id === id)!
  expect(p).toBeDefined()
  expect([p.x, p.y, p.z]).toEqual(anchor)
  for (let cz = chunkOf(p.minZ); cz <= chunkOf(p.maxZ); cz++) for (let cx = chunkOf(p.minX); cx <= chunkOf(p.maxX); cx++) {
    const column = world.terrain.generateColumn(cx, cz)
    world.acceptData(cx, cz, world.request(cx, cz).revision, column.data, column.oceanFloor, column.sections)
  }
  const cap = Block.CopperRidge + p.rotation
  expect(world.read(...p.world(high * span, p.topY - p.y, 0))).toBe(cap)
  expect(world.read(...p.world(-high * span, p.topY - p.y - 3, 0))).toBe(cap)

  const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]
  const [x, y, z] = p.accessPoints[0].at
  const session = new Session(world.id, p.design.name, seed, 'collect', undefined, new IslandSimulation(world))
  session.player.teleport({ position: center([x, y + 1, z]), yaw: 0, pitch: 0 })
  walkTo(session, center(p.world(-1, 1, 1)))
  const use = new InteractionSystem(session, { changed() {}, notice() {}, fireChanged() {},
    useChest: cell => { session.chest = cell }, useStation: cell => { session.station = cell } })
  function useAt(cell: Vec3, height: number) {
    const [ex, ey, ez] = session.player.eye
    const dx = cell[0] + .5 - ex, dz = cell[2] + .5 - ez
    session.player.pose.yaw = Math.atan2(-dx, -dz)
    session.player.pose.pitch = Math.atan2(cell[1] + height - ey, Math.hypot(dx, dz))
    use.step({ mine: false, place: true, interact: true, force: false }, .25, cell)
  }
  useAt(p.chests[0].at, .5)
  expect(session.activeChest).toEqual(p.chests[0].at)
  expect(session.moveChest(INVENTORY_SIZE, 0)).toBe(true)
  expect(session.moveChest(INVENTORY_SIZE + 1, 1)).toBe(true)
  session.closeChest()
  useAt(p.world(-1, 2, 2 - p.length), .7)
  expect(session.activeStation).toBe('loom')
  const recipe = recipes.find(entry => entry.result.id === Block.AuroraBand)!
  expect(craftRecipe(session.inventory, recipe, 2, session.activeStation)).toBe('')
  expect(session.inventory.count(Block.AuroraBand)).toBe(4)
  session.station = null
  session.select(session.inventory.slots.findIndex(slot => slot?.id === Block.AuroraBand))
  useAt(p.world(-1, 0, 3), .99)
  const marker = world.read(...p.world(-1, 1, 3))
  expect(blocks[marker].drop).toBe(Block.AuroraBand)
  expect(blocks[marker].light?.kind).toBe('glow')
  expect(session.inventory.count(Block.AuroraBand)).toBe(3)
})
