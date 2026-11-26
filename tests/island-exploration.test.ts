import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Euler, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { IslandNetwork } from '../server/island-network'
import { RoomStore } from '../server/room-store'
import { bodyClear } from '../src/game/player'
import { Voyage } from '../src/game/voyage'
import type { RoomRecord } from '../src/multiplayer/protocol'
import { oarStroke } from '../src/render/oar-stroke'
import { Block } from '../src/world/blocks'
import { chunkOf, GENERATOR_VERSION } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { WATERLINE } from '../src/world/ocean'
import { ISLAND_SEPARATION, SAILING_RANGE, SEARCH_END, SEARCH_HALF_WIDTH, SEARCH_START, chartDistance, chartPosition, courseFrom, islandPosition, pointOnCourse } from '../src/world/sea-chart'
import type { ChartPoint, IslandLocation } from '../src/world/sea-chart'
import { World } from '../src/world/world'

const first = 'A234567'
const second = 'B234567'
const third = 'C234567'
const record = (code: string): RoomRecord =>
  ({ code, seed: code, generator: GENERATOR_VERSION, time: 78, deltas: [], fires: [], mode: 'collect' })
const empty = () => 0

test('an older island network without an island at the origin still has a shared entry island', () => {
  const directory = mkdtempSync(join(tmpdir(), 'wuerfelwild-entry-'))
  try {
    const store = new RoomStore(directory)
    expect(new IslandNetwork(store).startCode).toBeUndefined()
    store.write({ ...record(first), location: { cell: [4, 0] } })
    expect(new IslandNetwork(store).startCode).toBe(first)
    store.write({ ...record(second), location: { cell: [0, 0] } })
    expect(new IslandNetwork(store).startCode).toBe(second)
  } finally { rmSync(directory, { recursive: true, force: true }) }
})

test('free discoveries persist their exact positions and connect by actual distance', () => {
  const directory = mkdtempSync(join(tmpdir(), 'wuerfelwild-chart-'))
  try {
    const store = new RoomStore(directory)
    store.write({ ...record(first), mode: 'free' })
    const network = new IslandNetwork(store)
    const initial = network.chart(first, empty)!
    expect(initial.routes).toEqual([])
    expect(initial.origin.mode).toBe('free')
    expect(() => network.explore(first, 119, () => 99)).toThrow('keine neue Insel')
    expect(() => network.explore(first, 360, () => 0)).toThrow('ungültig')
    expect(store.list()).toHaveLength(1)
    const add = (code: string, location: IslandLocation) => {
      store.write({ ...record(code), location })
      network.add({ code, location, name: code, mode: 'collect', count: 0 })
    }
    const location = network.explore(first, 119, () => 0, () => .5)
    expect(location.position).not.toEqual(chartPosition(location.cell))
    add(second, location)
    expect(() => network.explore(first, 119, () => 0, () => .5)).toThrow('kein freier Platz')
    const farther = network.explore(second, 119, () => 0, () => .5)
    add(third, farther)
    const legacy = 'D234567'
    store.write({ ...record(legacy), location: { cell: [-1, 0] } })
    const reopened = new IslandNetwork(new RoomStore(directory))
    expect(reopened.chart(first, empty)?.routes.map(island => island.code).sort()).toEqual([second, legacy])
    expect(reopened.chart(first, empty)?.network.links.sort()).toEqual([[first, second], [first, legacy], [second, third]])
    expect(reopened.chart(second, empty)?.origin.location).toEqual(location)
    expect(reopened.chart(third, empty)?.origin.location).toEqual(farther)
    expect(reopened.canSail(third, first)).toBe(false)
    expect(reopened.canSail(third, second)).toBe(true)
    expect(reopened.canSail(first, legacy)).toBe(true)
    expect(chartDistance(islandPosition(location), islandPosition(farther))).toBeLessThan(SAILING_RANGE)
    expect(chartDistance(islandPosition(location), islandPosition(farther))).toBeGreaterThan(ISLAND_SEPARATION)
  } finally { rmSync(directory, { recursive: true, force: true }) }
})

test('any compass heading defines a wide rectangle inside the direct sailing range', () => {
  const origin: ChartPoint = [14, -7]
  for (let course = 0; course < 360; course++) {
    const [x, z] = pointOnCourse(origin, course, SEARCH_END)
    expect(courseFrom([x - origin[0], z - origin[1]])).toBe(course)
    for (const side of [-SEARCH_HALF_WIDTH, SEARCH_HALF_WIDTH]) {
      expect(chartDistance(origin, pointOnCourse(origin, course, SEARCH_END, side))).toBeLessThan(SAILING_RANGE)
      expect(chartDistance(origin, pointOnCourse(origin, course, SEARCH_START, side))).toBeGreaterThan(ISLAND_SEPARATION)
    }
  }
})

test('the same heading can find different positions on both sides of the search strip', () => {
  const directory = mkdtempSync(join(tmpdir(), 'wuerfelwild-strip-'))
  try {
    const store = new RoomStore(directory)
    store.write({ ...record(first), location: { cell: [0, 0] } })
    const network = new IslandNetwork(store)
    const [x, z] = chartPosition([0, 0])
    for (const side of [-1, 1]) {
      const values = [.44, side === -1 ? .15 : .85]
      const location = network.explore(first, 0, () => 0, () => values.shift()!)
      expect(location.position![1]).toBe(z - Math.round(SEARCH_START + .44 * (SEARCH_END - SEARCH_START)))
      expect(location.position![0]).toBe(x + side * 154)
    }
  } finally { rmSync(directory, { recursive: true, force: true }) }
})

test('new seeds yield different dry land sizes and different coastlines with reachable docks', () => {
  const seeds = ['Kiesel', 'Silberbucht', 'Nordwind', 'Wolkeninsel', 'Morgenbucht', 'Lotsenholm', 'Farn']
  const shapes = seeds.map(seed => {
    const world = new World(seed, seed)
    const land: string[] = []
    const step = world.width / 64
    for (let z = world.min; z <= world.max; z += step) {
      for (let x = world.min; x <= world.max; x += step) {
        if (world.terrain.surface(x, z) > WATERLINE) land.push(`${x},${z}`)
      }
    }
    const cx = chunkOf(world.dock.position[0]), cz = chunkOf(world.dock.position[2])
    for (const z of [cz - 1, cz, cz + 1].filter(z => z <= chunkOf(world.max))) {
      world.acceptData(cx, z, world.request(cx, z).revision, world.terrain.generate(cx, z))
    }
    const [x, y, z] = world.dock.position
    expect(world.dock.atLanding(world.dock.position)).toBe(true)
    expect(bodyClear(world.dock.position, world.read)).toBe(true)
    expect(world.read(Math.floor(x), y - 1, Math.floor(z))).toBe(Block.Dock)
    expect(world.terrain.surface(world.dock.centerX, Math.floor(world.dock.moored[2]))).toBeLessThanOrEqual(WATERLINE)
    expect(world.terrain.surface(0, 0)).toBeGreaterThan(WATERLINE)
    expect([world.min, world.max].every(edge => world.terrain.surface(edge, 0) <= WATERLINE &&
      world.terrain.surface(0, edge) <= WATERLINE)).toBe(true)
    return { land, area: land.length * step ** 2 }
  })
  expect(new Set(shapes.map(shape => shape.land.join(';'))).size).toBe(seeds.length)
  const sizes = shapes.map(shape => shape.area)
  expect(Math.max(...sizes) / Math.min(...sizes)).toBeGreaterThan(1.4)
})

test('the camera orbits during forward travel and the boat approaches a different mooring bow-first', () => {
  const start: Vec3 = [.5, 30.93, 91.8]
  const destination: Vec3 = [.5, 30.93, 61.8]
  const voyage = new Voyage({ code: second, name: 'Ziel', location: { cell: [1, -1] } }, 78, start, undefined, undefined, undefined, undefined,
    [8, 510, -30])
  const departure = voyage.frame()
  expect(Math.cos(departure.yaw)).toBeGreaterThan(.8)
  expect(departure.pitch).toBeGreaterThan(.42)
  voyage.advance(voyage.duration * .30 - .01, false)
  const outbound = voyage.frame()
  expect(voyage.advance(.02, false)).toBe('transfer')
  const sea = voyage.frame()
  expect(sea.boat.position[2] - outbound.boat.position[2]).toBeGreaterThan(0)
  expect(sea.boat.position[2] - outbound.boat.position[2]).toBeLessThan(1)
  expect(sea.land).toBe(0)
  expect(sea.yaw).not.toBeCloseTo(departure.yaw)
  voyage.advance(voyage.duration * .34, false)
  const cameraMoved = voyage.frame()
  expect(cameraMoved.boat.heading).toBe(departure.boat.heading)
  expect(cameraMoved.boat.position[2]).toBeGreaterThan(sea.boat.position[2])
  voyage.accepted = true
  voyage.advance(0, true, destination, 256, () => [0, 728, -40])
  const startArrival = voyage.islandFrame()
  expect(sea.land).toBe(0)
  expect(startArrival.land).toBe(1)
  expect(startArrival.seaMist).toBe(1)
  expect(startArrival.skyTurn).toBe(Math.PI)
  expect(startArrival.yaw).toBeCloseTo(cameraMoved.yaw + Math.PI)
  const anchor = startArrival.seaFrame!
  expect(anchor.blend).toBe(1)
  expect(anchor.offset[0] - startArrival.eye[0]).toBeCloseTo(cameraMoved.eye[0])
  expect(anchor.offset[1] - startArrival.eye[2]).toBeCloseTo(cameraMoved.eye[2])
  voyage.advance(voyage.duration * .06, true, destination)
  const crossing = voyage.islandFrame()
  expect(crossing.seaFrame?.offset).toEqual(anchor.offset)
  expect(crossing.seaFrame!.blend).toBeGreaterThan(0)
  expect(crossing.seaFrame!.blend).toBeLessThan(1)
  voyage.advance(voyage.duration * .06, true, destination)
  const approach = voyage.islandFrame()
  expect(approach.boat.position[2]).toBeLessThan(startArrival.boat.position[2])
  expect(Math.cos(approach.boat.heading)).toBe(-1)
  expect(approach.eye[2]).toBeGreaterThan(approach.boat.position[2])
  expect(approach.pitch).toBeGreaterThan(.45)
  expect(voyage.frame().boat.heading).toBe(departure.boat.heading)
  // The approach may run longer than planned so the boat can brake steadily into a distant mooring.
  expect(voyage.advance(voyage.duration * .30, true, destination)).toBe('landed')
  const landing = { position: [.5, 34.62, 53.5] as Vec3, yaw: 0, pitch: -.12 }
  const onFoot = { ...landing, position: [.5, 33, 53.5] as Vec3 }
  const ashore = voyage.islandFrame(landing, onFoot)
  expect(ashore.boat.position[2]).toBeCloseTo(destination[2])
  expect(ashore.eye).toEqual(landing.position)
  expect(Math.cos(ashore.yaw)).toBeCloseTo(Math.cos(landing.yaw))
  expect(ashore.rider).toMatchObject({ pose: onFoot, motion: 'Idle', visible: false })
  expect(ashore.seaMist).toBe(0)
  expect(ashore.seaFrame?.blend).toBe(0)
})

test('arrival keeps the pier ahead and the rider reaches the deck before the camera', () => {
  const mooring: Vec3 = [.5, 30.93, 100]
  const landing = { position: [.5, 33, 90] as Vec3, yaw: 0, pitch: -.12 }
  const camera = { ...landing, position: [.5, 34.62, 90] as Vec3 }
  const voyage = new Voyage({ code: second, name: 'Ziel', location: { cell: [1, 0] } }, 78)
  voyage.advance(voyage.duration * .30, false)
  voyage.accepted = true
  voyage.advance(voyage.duration * .34, true, mooring, 512, () => [170, 955, -20])
  let jumping = false, standing = false
  let previousPosition = voyage.islandFrame().boat.position[2]
  let previousEye = voyage.islandFrame().eye
  let landed = false
  for (let step = 0; step < 60 * 60 && !landed; step++) {
    landed = voyage.advance(1 / 60, true) === 'landed'
    const frame = voyage.islandFrame(camera, landing)
    expect(frame.boat.position[2]).toBeLessThanOrEqual(previousPosition)
    expect(frame.boat.heading).toBe(Math.PI)
    expect(Math.cos(frame.yaw)).toBeGreaterThan(.7)
    expect(Math.hypot(...frame.eye.map((value, axis) => value - previousEye[axis]))).toBeLessThan(1.2)
    if (frame.rider?.motion === 'Jump') jumping = true
    if (frame.rider?.motion === 'Idle' && frame.rider.visible) standing = true
    previousPosition = frame.boat.position[2]
    previousEye = frame.eye
  }
  expect(jumping && standing).toBe(true)
  expect(voyage.islandFrame(camera, landing).eye).toEqual(camera.position)
})

test('exploration raises the camera and sweeps the horizon before the approach', () => {
  const route = new Voyage({ code: second, name: 'Ziel', location: { cell: [1, -1] } }, 78)
  const search = new Voyage({ explore: 90 }, 78)
  for (const voyage of [route, search]) expect(voyage.advance(voyage.duration * .30, false)).toBe('transfer')
  for (const voyage of [route, search]) voyage.advance(1.5, false)
  expect(search.frame().eye[1]).toBeGreaterThan(route.frame().eye[1] + 2)
  expect(Math.cos(search.frame().yaw - route.frame().yaw)).toBeLessThan(.99)
  search.failure = 'Keine Insel entdeckt.'
  search.advance(search.duration * .17, true)
  expect(search.phase).toBe('sea')
  search.advance(search.duration * .17, true)
  expect(search.phase).toBe('arrival')
})

test('both oar blades move toward the stern in the water and recover in the air', () => {
  for (const side of [-1, 1]) {
    const tip = (phase: number) => {
      const { sweep, lift } = oarStroke(side, phase, 1)
      return new Vector3(side * 1.6, 0, 0).applyEuler(new Euler(0, sweep, lift))
    }
    expect(tip(.42).z).toBeLessThan(tip(.1).z)
    expect(tip(.87).z).toBeGreaterThan(tip(.65).z)
    expect(tip(.42).y + .72).toBeLessThan(0)
    expect(tip(.65).y + .72).toBeGreaterThan(0)
    expect(tip(0).distanceTo(tip(1))).toBeCloseTo(0)
  }
})
