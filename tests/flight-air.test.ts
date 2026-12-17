import { expect, test } from 'vitest'
import { streetLift } from 'slop3.js/physics/cloud-streets'
import { IslandFlightAir } from '../src/game/flight-air'
import { GliderFlight, type FlightAir } from '../src/game/glider'
import { advanceIslandMoment } from '../src/game/island-clock'
import { PlayerController, type Movement } from '../src/game/player'
import { Block } from '../src/world/block-ids'
import { HEIGHT, type BlockReader, type Vec3 } from '../src/world/grid'
import { clearWeather, IslandWeather } from '../src/world/weather'

const day = { time: 120, weatherTime: 21, windTravel: [0, 0] as [number, number] }
const night = { ...day, time: 360 }
const calm = { ...clearWeather, east: 0, south: 0, wind: 0 }
const breeze = { ...calm, east: .42, wind: .42, cloud: .37 }
const storm = { ...calm, east: .83, wind: .83, storms: .95, rain: 1, wetness: 1, cloud: .95 }
const neutral: Movement = { forward: 0, strafe: 0, fast: false, jump: false, descend: false }
const ground: BlockReader = (_x, y) => y <= 0 ? Block.Stone : Block.Air
const terrain = (surface = (_x: number, _z: number) => 56) => ({
  minX: -1024, maxX: 1023, minZ: -1024, maxZ: 1023, surface, waterlineAt: () => 32, naturalSurfaceBlock: () => Block.Granite,
})
function launch(height: number, read = ground) {
  const player = new PlayerController({ position: [0, height, 0], yaw: 0, pitch: 0 }, read)
  expect(player.toggleGlider()).toBe('opened')
  return player
}
function fly(player: PlayerController, seconds: number, input = neutral, air?: FlightAir) {
  for (let tick = 0; tick < seconds * 60; tick++) player.step(input, 1 / 60, undefined, air)
}

test('neutral glide covers about eight horizontal meters per meter of height and a dive reaches 25 m/s', () => {
  const touring = launch(101), diving = launch(101)
  fly(touring, 66)
  expect(touring.gliding).toBe(true)
  expect(touring.pose.position[2]).toBeCloseTo(-792, 0)
  expect(touring.pose.position[1]).toBeCloseTo(1.93, 0)
  fly(diving, 5, { ...neutral, forward: 1 })
  expect(diving.glideSpeed).toBeCloseTo(25, 0)
  expect(diving.pose.position[1]).toBeLessThan(75)
})

test('wind changes ground speed without changing airspeed and climb is capped at a net 15 m/s', () => {
  const still = launch(50), carried = launch(50)
  fly(still, 4)
  fly(carried, 4, neutral, { east: 3, south: -4, up: 21 })
  expect(carried.glideSpeed).toBeCloseTo(still.glideSpeed)
  expect(carried.pose.position[0]).toBeCloseTo(12)
  expect(carried.pose.position[2] - still.pose.position[2]).toBeCloseTo(-16)
  expect(carried.pose.position[1]).toBeGreaterThan(104)
  expect(carried.flightReadout?.vertical).toBeCloseTo(15, 2)
})

test('braking makes the sustained turn about ten meters wide in radius', () => {
  const cruise = new GliderFlight(0, 12), braked = new GliderFlight(0, 12)
  for (let i = 0; i < 180; i++) {
    cruise.step(0, -1, 1 / 60)
    braked.step(1, -1, 1 / 60)
  }
  const radius = (wing: GliderFlight, brake: number) => wing.speed / (Math.abs(wing.step(brake, -1, 1 / 60)) * 60)
  expect(radius(braked, 1)).toBeLessThan(11)
  expect(radius(braked, 1)).toBeLessThan(radius(cruise, 0) * .36)
})

test('an upward impact folds the wing without treating the player as landed', () => {
  const player = launch(10, (_x, y) => y === 14 ? Block.Stone : ground(0, y, 0))
  for (let i = 0; i < 120 && player.gliding; i++) fly(player, 1 / 60, neutral, { east: 0, south: 0, up: 20 })
  expect(player.gliding).toBe(false)
  expect(player.grounded).toBe(false)
  expect(player.pose.position[1]).toBeCloseTo(14 - 1.78, 3)
})

test('a seeded hot island produces strong cores, while night and heavy rain take away solar lift', () => {
  const air = new IslandFlightAir(terrain(), 'Kiefernhang')
  let strongest: Vec3 = [0, 95, 0], maximum = 0
  for (let z = -472; z <= 472; z += 18) for (let x = -472; x <= 472; x += 18) {
    const point: Vec3 = [x, 95, z]
    const up = air.sample(point, day, calm).up
    if (up > maximum) { strongest = point; maximum = up }
  }
  expect(maximum).toBeGreaterThan(17)
  expect(air.sample(strongest, day, calm).source).toBe('thermal')
  expect(air.sample(strongest, day, calm)).toEqual(new IslandFlightAir(terrain(), 'Kiefernhang').sample(strongest, day, calm))
  expect(air.sample(strongest, night, calm).up).toBe(0)
  expect(air.sample(strongest, day, storm).up).toBeLessThan(2)
  const later = advanceIslandMoment(day, 150, new IslandWeather('Kiefernhang', 'alpen'))
  expect(later.time).toBe(157.5)
  expect(air.sample(strongest, later, calm).up).toBeGreaterThan(maximum * .7)

  const circling = launch(strongest[1])
  circling.pose.position = [strongest[0] + 10, strongest[1], strongest[2]]
  for (let i = 0; i < 12 * 60; i++) {
    const scene = { ...day, weatherTime: day.weatherTime + i / 60 }
    fly(circling, 1 / 60, { ...neutral, forward: -1, strafe: -1 }, air.sample(circling.pose.position, scene, calm))
  }
  expect(circling.pose.position[1] - strongest[1]).toBeGreaterThan(80)
  expect(Math.hypot(circling.pose.position[0] - strongest[0], circling.pose.position[2] - strongest[2])).toBeLessThan(35)
})

test('a strong thermal lets a braked glider circle to 1,000 meters from low terrain in a light wind', () => {
  const wind = { ...calm, east: .14, wind: .14 }
  const air = new IslandFlightAir(terrain(), 'Kiefernhang')
  let strongest: Vec3 = [0, 95, 0], maximum = 0
  for (let z = -350; z <= 350; z += 12) for (let x = -350; x <= 350; x += 12) {
    const point: Vec3 = [x, 95, z]
    const up = air.sample(point, day, wind).up
    if (up > maximum) { strongest = point; maximum = up }
  }
  const pilot = launch(strongest[1])
  pilot.pose.position = [strongest[0] + 10, strongest[1], strongest[2]]
  const turn = { ...neutral, forward: -1, strafe: -1 }
  const climate = new IslandWeather('Kiefernhang', 'alpen')
  for (let i = 0; i < 95 * 60; i++) {
    const scene = advanceIslandMoment(day, i / 60, climate)
    fly(pilot, 1 / 60, turn, air.sample(pilot.pose.position, scene, wind))
  }
  expect(pilot.gliding).toBe(true)
  expect(pilot.pose.position[1]).toBeGreaterThanOrEqual(1000)
  expect(pilot.pose.position[1]).toBeLessThan(HEIGHT)
  expect(air.sample([pilot.pose.position[0], HEIGHT, pilot.pose.position[2]], day, calm).up).toBe(0)
})

test('the windward slope lifts and the same slope in reverse wind sinks', () => {
  const air = new IslandFlightAir(terrain(x => Math.round(70 + x * .6)), 'Grat')
  const point: Vec3 = [0, 85, 0]
  expect(air.sample(point, night, breeze)).toMatchObject({ source: 'ridge' })
  expect(air.sample(point, night, breeze).up).toBeGreaterThan(2)
  const reverse = air.sample(point, night, { ...breeze, east: -breeze.east })
  expect(reverse.source).toBe('lee')
  expect(reverse.up).toBeLessThan(-1.2)
  expect(air.sample([0, 240, 0], night, breeze).source).toBeUndefined()
})

test('cloud rows in fair weather mark a continuous band of lift aligned with the wind', () => {
  const air = new IslandFlightAir(terrain(), 'Wolkenkamm')
  const rows = air.streets([0, 130, 0], day, breeze)
  expect(rows.length).toBeGreaterThan(0)
  const row = rows[0]
  expect(row).toMatchObject({ east: 1, south: 0 })
  for (const along of [-170, 0, 170]) {
    expect(streetLift(row, [row.x + along, row.ceiling - 42, row.z])).toBeGreaterThan(3)
  }
  expect(streetLift(row, [row.x, row.ceiling - 42, row.z + 60])).toBe(0)
  expect(streetLift(row, [row.x, row.ceiling + 5, row.z])).toBe(0)
  const fromGame = rows.map(row => air.sample([row.x, row.ceiling - 36, row.z], day, breeze))
  expect(fromGame.some(sample => sample.source === 'street' && sample.up > 3)).toBe(true)
  const high = rows.find(row => row.ceiling === 1000)!
  expect(high).toBeDefined()
  expect(rows.some(row => row.ceiling > 500 && row.ceiling < 800)).toBe(true)
  expect(air.sample([high.x, high.ceiling - 42, high.z], day, breeze).up).toBeGreaterThan(3)
  expect(air.streets([0, 130, 0], day, calm)).toEqual([])
  expect(air.streets([0, 130, 0], day, storm)).toEqual([])

  const touring = new PlayerController({ position: [row.x - 180, row.ceiling - 55, row.z], yaw: -Math.PI / 2, pitch: 0 }, ground)
  expect(touring.toggleGlider()).toBe('opened')
  for (let i = 0; i < 19 * 60; i++) {
    fly(touring, 1 / 60, neutral, air.sample(touring.pose.position, day, breeze))
  }
  expect(touring.pose.position[0] - row.x).toBeGreaterThan(75)
  expect(touring.pose.position[1]).toBeGreaterThan(row.ceiling - 35)
})
