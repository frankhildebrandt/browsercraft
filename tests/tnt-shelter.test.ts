import { expect, test } from 'vitest'
import { blastShelter, metroShelters } from '../src/game/tnt/blast-shelter'
import type { Vec3 } from '../src/world/grid'
import type { MetroNetwork } from '../src/world/metro/network'
import { World } from '../src/world/world'

test('the harbour around the dock is sheltered from blasts, the island interior is not', () => {
  const world = new World('shelter', 'Hafenschutz')
  const sheltered = blastShelter(world)
  const [x, y, z] = world.dock.position.map(Math.floor)
  expect(sheltered([x, y, z])).toBe(true)
  expect(sheltered([x + 1, y - 3, z - 2])).toBe(true)
  expect(sheltered([0, 30, 0])).toBe(false)
})

test('stations and straight track sections keep a margin around their rails', () => {
  const network = {
    stops: [{ platform: [10, -20, 10], entrance: [14, 30, 10], shaft: [12, -20, 10], rail: [10, -21, 12], oppositeRail: [10, -21, 8] }],
    lines: [{ height: -21, track: [[0, 100], [0, 200], [50, 200]] }],
  } as unknown as MetroNetwork
  const boxes = metroShelters(network)
  const inside = (cell: Vec3) => boxes.some(([min, max]) => cell.every((value, axis) => value >= min[axis] && value <= max[axis]))
  expect(inside([12, 0, 10])).toBe(true)
  expect(inside([12, 36, 10])).toBe(true)
  expect(inside([30, 0, 10])).toBe(false)
  expect(inside([2, -20, 150])).toBe(true)
  expect(inside([25, -17, 202])).toBe(true)
  expect(inside([10, -20, 150])).toBe(false)
  expect(inside([0, 0, 150])).toBe(false)
  expect(metroShelters(undefined)).toEqual([])
})
