import { expect, test } from 'vitest'
import { blastResistance } from '../src/game/tnt/blast-resistance'
import { BLAST_RADIUS, MAX_BLAST_CELLS, planBlast } from '../src/game/tnt/blast'
import type { BlastSite } from '../src/game/tnt/blast'
import { Block } from '../src/world/block-ids'
import { UNKNOWN } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'

const center: Vec3 = [0, 20, 0]
const distance = ([x, y, z]: readonly number[]) => Math.hypot(x + .5 - .5, y - center[1], z)
const filled = (block: number, overrides: (x: number, y: number, z: number) => number | undefined = () => undefined): BlastSite => ({
  read: (x, y, z) => overrides(x, y, z) ?? (x === center[0] && y === center[1] && z === center[2] ? Block.Air : block),
  sheltered: () => false,
})

test('soft ground resists less than stone, bedrock, liquids, the dock and unknown cells not at all', () => {
  expect(blastResistance(Block.Earth)).toBeLessThan(blastResistance(Block.Boards))
  expect(blastResistance(Block.Leaves)).toBeLessThan(blastResistance(Block.Earth))
  expect(blastResistance(Block.Boards)).toBeLessThan(blastResistance(Block.Stone))
  for (const immune of [Block.Base, Block.Water, Block.Lava, Block.Dock, Block.DockStone, UNKNOWN]) {
    expect(blastResistance(immune)).toBe(Infinity)
  }
})

test('a blast tears a big rough crater that reaches further through earth than through stone', () => {
  const earth = planBlast(center, filled(Block.Earth), 7)
  const stone = planBlast(center, filled(Block.Stone), 7)
  const reach = (cells: readonly number[][]) => Math.max(...cells.map(distance))
  expect(earth.removed.length).toBeGreaterThan(350)
  expect(reach(earth.removed)).toBeGreaterThan(4.4)
  expect(reach(earth.removed)).toBeLessThan(BLAST_RADIUS * 1.1)
  expect(reach(stone.removed)).toBeGreaterThan(3.5)
  expect(stone.removed.length).toBeGreaterThan(150)
  expect(stone.removed.length).toBeLessThan(earth.removed.length)
  expect(earth.removed.every(([, , , block]) => block === Block.Earth)).toBe(true)
})

test('immune blocks and sheltered cells stay while their neighbours go', () => {
  const site = filled(Block.Earth, (x, y) => x === 1 ? Block.Base : y === 19 ? Block.Water : undefined)
  const sheltered = { ...site, sheltered: ([x]: Vec3) => x < 0 }
  const plan = planBlast(center, sheltered, 7)
  expect(plan.removed.length).toBeGreaterThan(10)
  expect(plan.removed.some(([x, y]) => x === 1 || x < 0 || y === 19)).toBe(false)
})

test('the plan is deterministic, closest first and capped', () => {
  const site = filled(Block.Leaves)
  expect(planBlast(center, site, 3)).toEqual(planBlast(center, site, 3))
  const capped = planBlast(center, site, 3, 20)
  expect(capped.removed).toEqual(planBlast(center, site, 3).removed.slice(0, 20))
  const distances = capped.removed.map(distance)
  expect(distances).toEqual([...distances].sort((a, b) => a - b))
  expect(planBlast(center, site, 3).removed.length).toBeLessThanOrEqual(MAX_BLAST_CELLS)
})

test('other charges in reach are reported for a chain reaction instead of being removed', () => {
  const site = filled(Block.Earth, (x, y, z) => x === 2 && y === 20 && z === 0 ? Block.Tnt : undefined)
  const plan = planBlast(center, site, 7)
  expect(plan.charges).toEqual([[2, 20, 0]])
  expect(plan.removed.some(([x, y, z]) => x === 2 && y === 20 && z === 0)).toBe(false)
})
