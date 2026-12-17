import { expect, test } from 'vitest'
import { stationSigns } from '../src/render/metro-station-signs'
import { metroTransferLines } from '../src/ui/metro-wayfinding'
import { Block } from '../src/world/block-ids'
import type { Vec3 } from '../src/world/grid'
import { metroWagons } from '../src/world/metro/network'
import { metroTimetable } from '../src/world/metro/timetable'
import { metroStairs, metroTransferLevel } from '../src/world/metro/stairs'
import { Terrain } from '../src/world/terrain'
import { platformSteps, terrainReader, walk, walkable, walkStairs } from './metro-walk'

test('both sides of the city ring exchange passengers with the north-south line in both directions', () => {
  const { lines, stops } = new Terrain('urban:Kiesel', undefined, 3072, 'wild', 'urban').metro!.network
  for (const z of [-434, 333]) {
    const pair = [0, 2].map(line => stops.find(s => s.line === line &&
      Math.hypot(s.platform[0] - 2.5, s.platform[2] - z - .5) < 40 && metroTransferLines(s, stops).includes(2 - line)))
    expect(pair.every(Boolean), `U1 ↔ U3 at 2 / ${z}`).toBe(true)
    const [main, ring] = pair
    expect(main!.name).toBe(ring!.name)
    expect(main!.interchange).toBe(ring!.interchange)
    for (const stop of [main!, ring!]) {
      const line = lines[stop.line], table = metroTimetable(line)
      const forward = table.arrival(0, stop.id, 0) + .1
      const car = line.reverse ? table.cars - 1 : 0
      const backward = table.arrival(car, stop.id, forward + 5) + .1
      const visits = [table.frame(0, forward), table.frame(car, backward)]
      expect(visits.map(v => v.stop)).toEqual([stop.id, stop.id])
      expect(visits.map(v => v.position)).toEqual([stop.rail, stop.oppositeRail])
    }
  }
})

test('passengers leaving the stair can read the track and next stop on the back of each sign', () => {
  const network = new Terrain('urban:Kiesel', undefined, 3072, 'wild', 'urban').metro!.network
  const ring = network.stops.find(s => s.line === 2 && s.platformStair !== undefined && s.platform[2] < -420)!
  const nearby = stationSigns(network).filter(s => Math.hypot(s.position[0] - ring.platform[0],
    s.position[1] - ring.platform[1], s.position[2] - ring.platform[2]) < 7)
  const stairs = nearby.filter(s => s.title === 'Umstieg' && s.arrow === '↑')
  expect(stairs).toHaveLength(2)
  for (const front of stairs) {
    const back = nearby.find(s => s.line === ring.line && s.position.every((v, i) => v === front.position[i]))
    const second = Math.abs(front.position[2] - ring.oppositeRail![2]) < Math.abs(front.position[2] - ring.rail[2])
    expect(back?.title).toBe(second ? 'Gleis 2' : 'Gleis 1')
    expect(Math.cos(back!.yaw - front.yaw)).toBeCloseTo(-1)
    const train = metroTimetable(network.lines[ring.line])
    const car = second ? train.cars - 1 : 0
    const next = train.journey(car, train.arrival(car, ring.id, 0) + .1).upcoming[0]
    expect(back?.subtitle).toContain(network.stops[next].name)
  }
})

test('a set-back entrance at a bend still serves one stop per line', () => {
  const { stops } = new Terrain('GB3Z4US~reich', undefined, 3072, 'oval', 'alpen').metro!.network
  const partners = stops.filter(stop => stop.interchange === 0)
  expect(partners.map(s => s.line)).toEqual([0, 1])
})

test('a branching island line uses the rail crossing instead of a distant street entrance', () => {
  const { stops } = new Terrain('Wechsel 814~wild', undefined, 1536, 'archipelago', 'alpen').metro!.network
  for (const [line, x, z] of [[0, 50, -156], [1, 129, -130]]) {
    const nearby = stops.filter(s => s.transfer && Math.hypot(s.platform[0] - x, s.platform[2] - z) < 90)
    expect(nearby.some(s => s.line === line && nearby.some(other => other.line === 2 &&
      other.interchange === s.interchange))).toBe(true)
  }
})

test('a three-line hub does not swallow the neighbouring junction where the branch bends back', () => {
  const { stops } = new Terrain('Wechsel 61~wild', undefined, 4096, 'oval', 'kreidebruch').metro!.network
  const nearby = stops.filter(s => s.transfer && Math.hypot(s.platform[0] + 76, s.platform[2] + 102) < 80)
  expect(nearby.some(s => s.line === 1 && nearby.some(other => other.line === 2 &&
    other.interchange === s.interchange))).toBe(true)
})

test('a third line along a busy pair of tracks stops locally, keeping the remote interchange separate', () => {
  const island = new Terrain('Wechsel 256~reich', undefined, 5120, 'archipelago', 'steppe')
  const { stops } = island.metro!.network
  const junction = stops.filter(s => s.interchange === 0)
  expect(junction.map(s => s.line)).toEqual([0, 1, 2])
  for (const stop of junction) expect(Math.hypot(stop.platform[0] - 19, stop.platform[2] - 343)).toBeLessThan(80)
  const read = terrainReader(island)
  for (const stop of stops.filter(s => s.transfer && s.platformStair === undefined)) {
    const connected = walkable(read, metroStairs(stop).port!, metroTransferLevel(stop))
    for (const other of stops.filter(s => s.interchange === stop.interchange)) {
      expect(connected.has(metroStairs(other).port!.join(',')), stop.name).toBe(true)
    }
    walkStairs(read, stop, false)
    walkStairs(read, stop, true)
  }
})

test('a surface ramp ends before all three wagons open their doors at a three-line interchange', () => {
  const { lines, stops } = new Terrain('Wechsel 109~wild', undefined, 4096, 'archipelago', 'birkenhain').metro!.network
  const group = stops.filter(s => s.interchange === 0)
  expect(group.map(s => s.line)).toEqual([0, 1, 2])
  for (const stop of group) {
    const line = lines[stop.line], table = metroTimetable(line)
    const time = table.arrival(0, stop.id, 0) + 1
    for (const wagon of metroWagons(line)) expect(table.frame(0, time, wagon).position[1]).toBe(stop.rail[1])
  }
})

test('a hillside approach above a station leaves its underground passage open', () => {
  const island = new Terrain('GB3Z4US~reich', undefined, 3072, 'archipelago', 'alpen')
  const { stops } = island.metro!.network
  const entrance = stops.find(s => s.transfer && s.trailApproach && s.line === 1)!
  const other = stops.find(s => s.interchange === entrance.interchange && s.line === 2)!
  const reachable = walkable(terrainReader(island), metroStairs(entrance).port!, metroTransferLevel(entrance))
  expect(reachable.has(metroStairs(other).port!.join(','))).toBe(true)
})

test('three underground platforms share one map marker with no circular entrance reference', () => {
  const { stops } = new Terrain('Wechsel 89~wild', undefined, 4096, 'oval', 'urban').metro!.network
  const group = stops.filter(s => s.interchange === 2)
  expect(group.map(s => s.line)).toEqual([0, 1, 2])
  const markers = group.filter(s => s.sharedEntrance === 'underground')
  expect(markers).toHaveLength(1)
  expect(group.filter(s => s.sharedEntrance === markers[0].id)).toHaveLength(2)
})

test('one stair links the island platforms at both ring crossings, in both directions', () => {
  const island = new Terrain('urban:Kiesel', undefined, 3072, 'wild', 'urban')
  const { stops } = island.metro!.network
  const read = terrainReader(island)
  for (const z of [-434, 333]) {
    const ring = stops.find(s => s.line === 2 && s.transfer && Math.abs(s.platform[2] - z) < 1)!
    const main = stops.find(s => s.interchange === ring.interchange && s.line === 0)!
    const steps = platformSteps(main, ring)
    expect(walk(read, steps)[1]).toBeCloseTo(ring.platform[1], 0)
    expect(walk(read, steps.reverse())[1]).toBeCloseTo(main.platform[1], 0)
  }
})

test('passengers on the far edge can walk through the stairwell to change platforms', () => {
  const island = new Terrain('urban:Kiesel', undefined, 3072, 'wild', 'urban')
  const ring = island.metro!.network.stops.find(s => s.line === 2 && s.platformStair !== undefined && s.platform[2] < 0)!
  const [x, y, z] = ring.platform
  const read = terrainReader(island)
  const through: Vec3[] = [[x - 2, y, z + 6], [x - 2, y, z - 6]]
  expect(walk(read, through)[2]).toBeCloseTo(z - 6, 0)
  expect(walk(read, through.reverse())[2]).toBeCloseTo(z + 6, 0)
})

test('both edges have unobstructed signs at the foot of the stairs', () => {
  const island = new Terrain('urban:Kiesel', undefined, 3072, 'wild', 'urban')
  const network = island.metro!.network
  const ring = network.stops.find(s => s.line === 2 && s.platformStair !== undefined && s.platform[2] < 0)!
  const [, y, z] = ring.platform
  const read = terrainReader(island)
  const signs = stationSigns(network).filter(s => s.title === 'Umstieg' &&
    Math.abs(s.position[2] - z) < 9 && Math.abs(s.position[1] - y) < 4)
  for (const { position: [x, h, z], yaw } of signs) {
    for (const edge of [-1.45, 0, 1.45]) {
      expect(read(Math.floor(x + edge * Math.cos(yaw)), Math.floor(h), Math.floor(z - edge * Math.sin(yaw)))).toBe(Block.Air)
    }
  }
  for (const normal of [-1, 1]) expect(signs.some(s => Math.cos(s.yaw) * normal > .99)).toBe(true)
})
