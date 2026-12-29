import { expect, test } from 'vitest'
import { ahead } from '../src/game/liner-track'
import type { Vec3 } from '../src/world/grid'
import { linerModel } from '../src/world/liner-model'
import { LINER_ID, linerMooring } from '../src/world/liner-port'
import type { WorldBox } from '../src/world/liner-port'
import { prefabBearings } from '../src/world/prefabs/island/landmark-view'
import { Lighter, QUAY, QUAY_EDGE, lighterBerths } from '../src/world/prefabs/island/parts/titanic/berth'
import { BOW, Deck, HALF_BEAM, KEEL, LENGTH, funnelStations } from '../src/world/prefabs/island/parts/titanic/frame'
import { lightersAlongside } from '../src/world/prefabs/island/parts/titanic/liner'
import { FUNNEL_TOP } from '../src/world/prefabs/island/parts/titanic/machinery-plan'
import { Terrain } from '../src/world/terrain'

const PORT = 'steppe:Hafen 9~reich~liner'
const berth = { x: 40, y: 30, z: -70, seed: 1912 }
/** Half the width of the open funnel shafts, down which the sky looks into the boiler rooms. */
const UPTAKE = 2

/** The corners of a model mesh with their normals. */
function* corners({ positions, normals }: NonNullable<ReturnType<typeof linerModel>['land']>) {
  for (let i = 0; i < positions.length; i += 3) {
    yield { at: [positions[i], positions[i + 1], positions[i + 2]] as Vec3, normal: [normals[i], normals[i + 1], normals[i + 2]] as Vec3 }
  }
}

const within = ([x, y, z]: Vec3, boxes: readonly WorldBox[]) => boxes.some(([min, max]) =>
  x >= min[0] && x <= max[0] && y >= min[1] && y <= max[1] && z >= min[2] && z <= max[2])

test('the model shows the whole outside of the ship from keel to funnel crowns', () => {
  const { land, glass } = linerModel(berth)
  const plating = [...corners(land!)]
  const reach = (axis: 0 | 1 | 2) => plating.reduce(([low, high], { at }) => [Math.min(low, at[axis]), Math.max(high, at[axis])], [Infinity, -Infinity])
  const facing = (x: number, side: number) => plating.filter(({ at, normal }) => at[0] === x && Math.sign(normal[0]) === side).length

  expect(reach(1)[0]).toBe(KEEL)
  expect(reach(1)[1]).toBeGreaterThan(FUNNEL_TOP)
  expect(reach(2)[0]).toBeLessThanOrEqual(BOW + 1)
  expect(reach(2)[1]).toBeGreaterThanOrEqual(BOW + LENGTH - 1)
  expect(facing(-HALF_BEAM, -1)).toBeGreaterThan(4000)
  expect(facing(HALF_BEAM + 1, 1)).toBeGreaterThan(4000)
  expect(glass!.positions.length).toBeGreaterThan(0)
})

test('the rooms and the machinery stay out of the model', () => {
  const { land, glass } = linerModel(berth)
  const boilerRooms = ({ at: [x, y, z] }: { at: Vec3 }) =>
    Math.abs(x) > UPTAKE && Math.abs(x) < HALF_BEAM - 2 && y > Deck.tankTop + 1 && y < Deck.G - 1 && z > BOW + 70 && z < BOW + 190
  const cabins = ({ at: [x, y, z] }: { at: Vec3 }) =>
    Math.abs(x) > UPTAKE && Math.abs(x) < HALF_BEAM - 5 && y > Deck.E + 1 && y < Deck.D - 1 && z > BOW + 60 && z < BOW + 200

  expect([...corners(land!)].filter(boilerRooms)).toHaveLength(0)
  expect([...corners(land!), ...corners(glass!)].filter(cabins)).toHaveLength(0)
})

test('three funnels smoke and the waterline follows the hull from stem to stern', () => {
  const { funnels, waterline } = linerModel(berth)
  const amidships = waterline.find(([z]) => z === 0)

  expect(funnels).toHaveLength(3)
  expect(funnels.every(([x, y]) => x === 0 && y === FUNNEL_TOP)).toBe(true)
  expect(funnels.map(([, , z]) => z)).toEqual([...funnels.map(([, , z]) => z)].sort((a, b) => a - b))
  expect(funnels[0][2]).toBeGreaterThan(BOW + funnelStations[0])
  expect(waterline[0][0]).toBe(BOW)
  expect(waterline.at(-1)![0]).toBeGreaterThan(BOW + LENGTH - 6)
  expect(waterline.length).toBeGreaterThan(LENGTH - 6)
  expect(waterline.every(([, port, starboard]) => port >= -HALF_BEAM && starboard <= HALF_BEAM && port <= starboard)).toBe(true)
  expect(amidships).toEqual([0, -HALF_BEAM, HALF_BEAM])
})

test('only a coaling port closes the water under lighters, three of them beside the hull', () => {
  const ports = Array.from({ length: 24 }, (_, seed) => ({ ...berth, seed }))
  const coaling = ports.filter(port => lightersAlongside(port).length)
  const rows = linerModel(coaling[0]).alongside

  expect(coaling.length).toBeGreaterThan(0)
  expect(coaling.length).toBeLessThan(ports.length)
  expect(linerModel(ports.find(port => !coaling.includes(port))!).alongside).toEqual([])
  expect(rows).toHaveLength(lighterBerths.length * Lighter.length)
  expect(rows.every(([z, port, starboard]) => port > HALF_BEAM && starboard === Lighter.outboard && z >= BOW + lighterBerths[0])).toBe(true)
})

test('the same berth always launches the same ship', () => {
  const first = linerModel(berth), second = linerModel({ ...berth })

  expect(second.land!.positions).toEqual(first.land!.positions)
  expect(second.waterline).toEqual(first.waterline)
})

test('a mooring holds the ship, her boats and the lighters alongside but nothing of the quay', () => {
  const liner = new Terrain(PORT, undefined, 512).prefabs.find(prefab => prefab.design.id === LINER_ID)!
  const { position, heading, hull } = linerMooring(liner)
  const cell = (x: number, y: number, z: number): Vec3 => {
    const [wx, wy, wz] = liner.world(x, y, z)
    return [wx + .5, wy + .5, wz + .5]
  }
  const [aheadX, aheadZ] = ahead(heading)

  expect(position).toEqual([liner.x + .5, liner.y, liner.z + .5])
  expect(position[0] + aheadX * 100).toBeCloseTo(cell(0, 0, -100)[0])
  expect(position[2] + aheadZ * 100).toBeCloseTo(cell(0, 0, -100)[2])
  for (const aboard of [cell(0, 5, 0), cell(0, 2, BOW + 1), cell(0, 2, BOW + LENGTH - 2), cell(-HALF_BEAM, KEEL + 1, 0),
    cell(HALF_BEAM, FUNNEL_TOP, 0), cell(HALF_BEAM + 2, Deck.boat + 1, 0), cell(-HALF_BEAM - 2, Deck.boat + 1, 0),
    cell(Lighter.inboard, 1, BOW + lighterBerths[0]), cell(Lighter.outboard, Lighter.heap, BOW + lighterBerths[2] + Lighter.length - 1)]) {
    expect(within(aboard, hull)).toBe(true)
  }
  for (const ashore of [cell(QUAY_EDGE, QUAY, 0), cell(QUAY_EDGE - 4, QUAY + 2, 60), cell(HALF_BEAM + 2, 1, 0), cell(Lighter.outboard + 1, 1, 0),
    cell(-HALF_BEAM - 1, Deck.E + 2, 72)]) {
    expect(within(ashore, hull)).toBe(false)
  }
})

test('the boxes of a mooring turn with the berth', () => {
  for (const [turn, bearing] of prefabBearings.entries()) {
    const { position, hull: [[min, max]] } = linerMooring({ ...berth, bearing, design: { id: LINER_ID } })
    const beam = 2 * HALF_BEAM + 1, across = turn % 2 ? 2 : 0, along = turn % 2 ? 0 : 2

    expect(max[across] - min[across]).toBe(beam)
    expect(max[along] - min[along]).toBeGreaterThan(LENGTH)
    expect(position[across]).toBe((min[across] + max[across]) / 2)
  }
})
