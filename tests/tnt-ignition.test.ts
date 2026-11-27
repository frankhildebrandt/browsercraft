import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/block-ids'
import { AREA, HEIGHT } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'

/** A player at a charge standing right in front of them, with the charge set on a stone floor. */
function atCharge(mode: 'free' | 'collect') {
  const session = new Session('ignition', 'Zündprobe', 'Seed', mode)
  session.player.teleport({ position: [-1.5, 25, .5], yaw: -Math.PI / 2, pitch: 0 })
  for (const x of [-1, 0]) {
    const column = session.world.request(x, 0)
    session.world.acceptData(x, 0, column.revision, new Uint16Array(AREA * HEIGHT))
  }
  session.world.set(0, 25, 0, Block.Stone)
  session.world.set(0, 26, 0, Block.Tnt)
  const notices: string[] = []
  const ignitions: Vec3[] = []
  const interaction = new InteractionSystem(session, {
    notice: message => notices.push(message), useStation: () => {}, changed: () => {}, fireChanged: () => {},
    ignite: cell => {
      ignitions.push(cell)
      return session.island.explosives.prime(cell, 'ada')
    },
  })
  const use = (force = false) => {
    interaction.reset()
    interaction.step({ mine: false, place: true, force }, 1 / 60)
  }
  return { session, interaction, notices, ignitions, use }
}

test('a torch in the hand lights the charge instead of being placed on it', () => {
  const { session, interaction, ignitions, use } = atCharge('free')
  expect(session.assign(0, Block.Torch)).toBe(true)
  interaction.aim()
  expect(interaction.preview).toBeUndefined()
  expect(interaction.placement).toBe('')
  use()
  expect(ignitions).toEqual([[0, 26, 0]])
  expect(session.world.read(0, 26, 0)).toBe(Block.Air)
  expect(session.world.read(-1, 26, 0)).toBe(Block.Air)
  expect(session.island.explosives.burning).toHaveLength(1)
})

test('a survival character lights a charge with the firestarter', () => {
  const { session, ignitions, use } = atCharge('collect')
  session.inventory.slots[0] = { id: Item.Firestarter, count: 1 }
  session.select(0)
  use()
  expect(ignitions).toHaveLength(1)
  expect(session.island.explosives.burning).toHaveLength(1)
})

test('other items, a modified use and an empty hand never light a charge', () => {
  const { session, ignitions, use } = atCharge('free')
  expect(session.assign(0, Block.Stone)).toBe(true)
  use()
  expect(session.world.read(-1, 26, 0)).toBe(Block.Stone)
  session.world.set(-1, 26, 0, Block.Air)
  expect(session.assign(0, Block.Torch)).toBe(true)
  use(true)
  expect(ignitions).toEqual([])
  expect(session.world.read(0, 26, 0)).toBe(Block.Tnt)
})

test('a refused ignition tells the player why', () => {
  const { session, notices, use } = atCharge('free')
  for (let z = 1; z <= 8; z++) {
    session.world.set(0, 26, z, Block.Tnt)
    expect(session.island.explosives.prime([0, 26, z], 'ada')).toBe('')
  }
  expect(session.assign(0, Block.Torch)).toBe(true)
  use()
  expect(notices.at(-1)).toMatch(/Ladungen/)
  expect(session.world.read(0, 26, 0)).toBe(Block.Tnt)
})
