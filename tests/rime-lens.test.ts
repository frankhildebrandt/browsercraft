import { expect, test } from 'vitest'
import { craftRecipe, recipes } from '../src/game/crafting'
import { InteractionSystem } from '../src/game/interaction'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { AREA, HEIGHT, type Vec3 } from '../src/world/grid'

const lens: Vec3 = [7, 81, 7]
const trays: Vec3[] = [[6, 80, 7], [8, 80, 7], [7, 80, 6], [7, 80, 8]]

function iceHouse() {
  const session = new Session('rime', 'Eishaus', 'wueste:Reifprobe~wild', 'collect')
  const { player, world } = session
  const notices: string[] = []
  const use = new InteractionSystem(session, { notice: message => notices.push(message),
    useStation() {}, changed() {}, fireChanged() {} })
  const column = world.request(0, 0)
  world.acceptData(0, 0, column.revision, new Uint16Array(AREA * HEIGHT))
  world.set(7, 80, 7, Block.Sandstone)
  world.set(...lens, Block.RimeLens)
  for (const [x, y, z] of trays) world.set(x, y - 1, z, Block.Sandstone)
  function focusLens() {
    player.teleport({ position: [7.5, 80, 10.5], yaw: 0, pitch: 0 })
    use.step({ mine: false, place: true, interact: true, force: false }, .25, lens)
  }
  return { session, world, player, use, notices, focusLens }
}

test('the rime lens leaves every mold untouched and explains all four positions when one is missing', () => {
  const { world, notices, focusLens } = iceHouse()
  for (const at of trays.slice(0, 3)) world.set(...at, Block.FilledIceMold)
  const before = world.snapshot()
  focusLens()
  expect(notices).toEqual(['Stelle vier gefüllte Eisformen direkt um den Sockel der Reiflinse.'])
  expect(world.snapshot()).toEqual(before)
})

test('a player freezes four molds, harvests the ice and refills the press with one bench recipe', () => {
  const { world, player, session, use, focusLens } = iceHouse()
  for (const at of trays) world.set(...at, Block.FilledIceMold)
  const molds = () => trays.map(at => world.baseAt(...at))
  focusLens()
  expect(world.baseAt(...lens)).toBe(Block.LitRimeLens)
  expect(session.fire.sources()).toMatchObject([{ cell: lens, light: { particles: { motion: 'mist' } } }])
  expect(molds()).toEqual(Array(4).fill(Block.Ice))
  focusLens()
  expect(world.baseAt(...lens)).toBe(Block.RimeLens)
  expect(session.fire.sources()).toHaveLength(0)
  expect(molds()).toEqual(Array(4).fill(Block.Ice))

  session.inventory.slots[0] = { id: Item.WoodPick, count: 1 }
  session.select(0)
  for (const at of trays) {
    const [x, y, z] = at
    player.teleport({ position: [x + .5, y + 1.2, z + .5], yaw: 0, pitch: -1.55 })
    use.step({ mine: true, place: false, force: false }, 1, at)
  }
  expect(session.inventory.count(Block.Ice)).toBe(4)
  expect(molds()).toEqual(Array(4).fill(Block.Air))

  const recipe = recipes.find(entry => entry.result.id === Block.FilledIceMold)!
  session.inventory.add(Block.Terracotta, 2)
  session.inventory.add(Block.CeramicJug, 1)
  expect(craftRecipe(session.inventory, recipe, 1, 'bench')).toBe('')
  expect(session.inventory.count(Block.FilledIceMold)).toBe(4)
  session.select(session.inventory.slots.findIndex(slot => slot?.id === Block.FilledIceMold))
  for (const [x, y, z] of trays) {
    player.teleport({ position: [x + .5, y + 1.2, z + .5], yaw: 0, pitch: -1.55 })
    use.step({ mine: false, place: true, interact: true, force: false }, .25, [x, y - 1, z])
  }
  expect(session.inventory.count(Block.FilledIceMold)).toBe(0)
  expect(molds()).toEqual(Array(4).fill(Block.FilledIceMold))
  focusLens()
  expect(molds()).toEqual(Array(4).fill(Block.Ice))
})
