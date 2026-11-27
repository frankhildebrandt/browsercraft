import { expect, test } from 'vitest'
import { Session } from '../src/game/session'
import { MAX_PRIMED_PER_ISLAND, MAX_PRIMED_PER_PLAYER } from '../src/game/tnt/explosives'
import type { TntBlast, TntFuse } from '../src/game/tnt/explosives'
import { PrimedBudget } from '../src/game/tnt/primed-budget'
import { Explosives } from '../src/game/tnt/explosives'
import { Block } from '../src/world/block-ids'
import { AREA, HEIGHT } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'

const STEP = 1 / 60

/** A survival session on two chunks of air with an earth slab from y 10 to 19 and its explosives wired to the world. */
function quarry() {
  const session = new Session('tnt', 'Sprengprobe', 'Test', 'collect')
  for (const x of [-1, 0]) for (const z of [-1, 0]) {
    const column = session.world.request(x, z)
    session.world.acceptData(x, z, column.revision, new Uint16Array(AREA * HEIGHT))
  }
  for (let y = 10; y < 20; y++) for (let x = -12; x < 12; x++) for (let z = -12; z < 12; z++) session.world.set(x, y, z, Block.Earth)
  const { explosives } = session.island
  session.world.onBlockChange = change => explosives.watch(change)
  const primed: TntFuse[] = [], blasts: TntBlast[] = []
  explosives.events = { primed: fuse => primed.push(fuse), exploded: blast => blasts.push(blast) }
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += STEP) session.island.advance(STEP, () => false)
  }
  return { session, explosives, primed, blasts, run }
}

test('placing a charge does not light it; lighting turns it into a burning fuse that goes off after four seconds', () => {
  const { session, explosives, primed, blasts, run } = quarry()
  const cell: Vec3 = [0, 20, 0]
  session.world.set(...cell, Block.Tnt)
  run(1)
  expect(explosives.burning).toEqual([])
  expect(explosives.prime(cell, 'ada')).toBe('')
  expect(session.world.read(...cell)).toBe(Block.Air)
  expect(primed).toEqual([{ id: 1, cell, detonateAt: session.weatherTime + 4 }])
  run(3.9)
  expect(blasts).toEqual([])
  run(.2)
  expect(blasts).toHaveLength(1)
  expect(blasts[0]).toMatchObject({ id: 1, cell, igniter: 'ada', chainSize: 1 })
  expect(blasts[0].removed.length).toBeGreaterThan(20)
  for (const [x, y, z] of blasts[0].removed) expect(session.world.read(x, y, z)).toBe(Block.Air)
  expect(explosives.burning).toEqual([])
})

test('only a charge can be lit', () => {
  const { session, explosives } = quarry()
  expect(explosives.prime([0, 15, 0], 'ada')).not.toBe('')
  expect(session.world.read(0, 15, 0)).toBe(Block.Earth)
})

test('a fire or lava next to a charge lights it without an igniter', () => {
  const { session, explosives, primed, run } = quarry()
  session.world.set(4, 20, 0, Block.Tnt)
  session.world.set(5, 20, 0, Block.Log)
  expect(session.fire.light([5, 20, 0])).toBe(true)
  run(.6)
  expect(primed.map(({ cell }) => cell)).toEqual([[4, 20, 0]])
  expect(explosives.burning).toHaveLength(1)
  session.world.set(-4, 20, 0, Block.Tnt)
  session.world.set(-5, 20, 0, Block.Lava)
  run(.1)
  expect(primed.map(({ cell }) => cell)).toContainEqual([-4, 20, 0])
})

test('a charge placed beside lava lights at once', () => {
  const { session, primed, run } = quarry()
  session.world.set(-5, 20, 0, Block.Lava)
  run(.1)
  session.world.set(-4, 20, 0, Block.Tnt)
  run(.1)
  expect(primed.map(({ cell }) => cell)).toEqual([[-4, 20, 0]])
})

test('a blast sets off charges in reach with a short fuse and counts the chain for the first igniter', () => {
  const { session, explosives, primed, blasts, run } = quarry()
  for (const x of [0, 2, 4]) session.world.set(x, 20, 0, Block.Tnt)
  explosives.prime([0, 20, 0], 'ada')
  run(4.05)
  expect(primed).toHaveLength(2)
  const fuse = primed[1].detonateAt - session.weatherTime
  expect(fuse).toBeGreaterThanOrEqual(.35)
  expect(fuse).toBeLessThanOrEqual(1.2)
  run(3)
  expect(primed).toHaveLength(3)
  expect(blasts.map(blast => [blast.igniter, blast.chainSize])).toEqual([['ada', 1], ['ada', 2], ['ada', 3]])
})

test('a player lights at most eight charges at once and an island at most 64', () => {
  const { session, explosives } = quarry()
  const row = (count: number, z: number) => Array.from({ length: count }, (_, x): Vec3 => [x - 11, 20, z])
  for (const cell of [...row(20, -10), ...row(20, -8), ...row(20, -6), ...row(20, -4)]) session.world.set(...cell, Block.Tnt)
  const lit = row(9, -10).map(cell => explosives.prime(cell, 'ada'))
  expect(lit.slice(0, MAX_PRIMED_PER_PLAYER)).toEqual(Array(MAX_PRIMED_PER_PLAYER).fill(''))
  expect(lit[8]).toMatch(/Ladungen/)
  expect(session.world.read(-3, 20, -10)).toBe(Block.Tnt)
  const others = [...row(20, -8), ...row(20, -6), ...row(20, -4)].map((cell, index) => explosives.prime(cell, `p${index % 10}`))
  expect(explosives.burning).toHaveLength(MAX_PRIMED_PER_ISLAND)
  expect(others.at(-1)).toMatch(/Insel/)
})

test('all islands share one budget of burning fuses', () => {
  const budget = new PrimedBudget(3)
  const first = quarry(), second = quarry()
  const left = new Explosives(first.session.world, first.session.fire, () => 0, budget)
  const right = new Explosives(second.session.world, second.session.fire, () => 0, budget)
  for (const x of [0, 2]) first.session.world.set(x, 20, 0, Block.Tnt)
  for (const x of [0, 2]) second.session.world.set(x, 20, 0, Block.Tnt)
  expect([left.prime([0, 20, 0]), left.prime([2, 20, 0]), right.prime([0, 20, 0])]).toEqual(['', '', ''])
  expect(right.prime([2, 20, 0])).not.toBe('')
  left.clear()
  expect(right.prime([2, 20, 0])).toBe('')
})

test('the crater edge sometimes catches fire on flammable blocks', () => {
  const { session, explosives, run } = quarry()
  for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) {
    const distance = Math.hypot(x, z)
    if (distance > 2.2 && distance < 4.5) session.world.set(x, 20, z, Block.Boards)
  }
  session.world.set(0, 20, 0, Block.Tnt)
  explosives.prime([0, 20, 0], 'ada')
  run(4.05)
  expect(session.fire.snapshot().length).toBeGreaterThan(0)
  expect(session.fire.snapshot().length).toBeLessThanOrEqual(6)
})
