import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { EYE, type Pose } from '../src/game/player'
import { RocketFlight } from '../src/game/rocket-flight'
import { RocketStation } from '../src/world/moon/rocket-station'

const shore = new RocketStation(19, 110, false, 21)
const moon = new RocketStation(0, 0, true, 4182)
const before: Pose = { position: [18.5, 34.6, 116.5], yaw: -1.6, pitch: .25 }
const after: Pose = { position: [.5, 62.6, 6.5], yaw: 0, pitch: .36 }

test('a flight cranes away from the pilot, lifts the rocket, waits in orbit, then eases onto the other pad', () => {
  const flight = new RocketFlight({ rocket: true })
  expect(flight.view(before, shore)).toMatchObject({ eye: before.position, pitch: before.pitch, yaw: before.yaw,
    rocket: { height: 0, thrust: 0, space: 0 }, progress: 0 })
  let previous = 0, burning = false, transfers = 0
  for (let i = 0; i < 400; i++) {
    if (flight.advance(.05, false) === 'transfer') transfers++
    const { rocket } = flight.view(before, shore)
    expect(rocket.height).toBeGreaterThanOrEqual(previous)
    if (rocket.thrust > .7 && rocket.height > 4) burning = true
    previous = rocket.height
  }
  expect(burning).toBe(true)
  expect(transfers).toBe(1)
  expect(previous).toBeGreaterThan(90)
  expect(flight.phase).toBe('orbit')
  expect(flight.view(before, shore)).toMatchObject({ land: 0, rocket: { space: 1 } })
  expect(flight.advance(4, true)).toBeUndefined()
  flight.accepted = true
  expect(flight.advance(4, false)).toBeUndefined()
  expect(flight.phase).toBe('orbit')
  let landed = false
  for (let i = 0; i < 240; i++) {
    const event = flight.advance(.05, true)
    const { rocket } = flight.view(after, moon)
    expect(rocket.height).toBeLessThanOrEqual(previous)
    previous = rocket.height
    if (event === 'landed') { landed = true; break }
  }
  expect(landed).toBe(true)
  expect(flight.view(after, moon)).toMatchObject({ eye: after.position, pitch: after.pitch, yaw: after.yaw,
    rocket: { height: 0, thrust: 0, space: 0 }, progress: 1 })
})

test('starting behind the rocket or by the gantry keeps the camera clear of the structures', () => {
  for (const station of [shore, moon]) {
    const solid = (x: number, y: number, z: number) => {
      const block = station.voxel(Math.floor(x), Math.floor(y), Math.floor(z))
      return block !== undefined && blocks[block].solid
    }
    const [x, y, z] = station.rocket
    for (let dx = -7; dx <= 7; dx++) for (let dz = -7; dz <= 11; dz++) {
      if (!station.atLanding([x + dx, y, z + dz]) || solid(x + dx, y, z + dz) || solid(x + dx, y + 1, z + dz)) continue
      const pilot: Pose = { position: [x + dx, y + EYE, z + dz], yaw: 0, pitch: 0 }
      const flight = new RocketFlight({ rocket: true })
      for (let i = 0; i < 40; i++) {
        flight.advance(.05, false)
        const { eye } = flight.view(pilot, station)
        if (solid(...eye)) throw new Error('Camera crossed a block from ' + pilot.position + ' at ' + eye)
      }
    }
  }
})

test('skipping waits for the server and a rejected return lands back on the same station', () => {
  const flight = new RocketFlight({ rocket: true, code: 'A234567', name: 'Himmelsbrücke' })
  flight.skipping = true
  expect(flight.advance(.1, false)).toBe('transfer')
  expect(flight.advance(.2, true)).toBeUndefined()
  flight.failure = 'Belegt'
  expect(flight.advance(4, false)).toBeUndefined()
  expect(flight.advance(.1, true)).toBe('landed')

  const retry = new RocketFlight(flight.destination)
  expect(retry.advance(7, false)).toBe('transfer')
  retry.failure = 'Belegt'
  expect(retry.advance(3, true)).toBeUndefined()
  expect(retry.label('Mond')).toContain('Rückkehr')
  expect(retry.advance(8, true)).toBe('landed')
  expect(retry.view(after, moon)).toMatchObject({ eye: after.position, rocket: { height: 0 } })
})
