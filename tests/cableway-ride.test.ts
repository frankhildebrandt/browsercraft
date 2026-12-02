import { expect, test } from 'vitest'
import { cablewayBoarding } from '../server/cableway-boarding'
import { transitObstacle } from '../src/game/transit-obstacle'
import { cablewayHint } from '../src/game/cableway-travel'
import { readClientMessage, type Peer } from '../src/multiplayer/protocol'
import { Block } from '../src/world/block-ids'
import type { CablewayRoute } from '../src/world/cableway/route'
import { cablewayFrame, cablewayPlatform, cablewaySeat, cablewayTimetable, CABLEWAY_DWELL, type CablewayAction } from '../src/world/cableway/service'
import type { Vec3 } from '../src/world/grid'

const route: CablewayRoute = {
  id: 0, name: 'Falkengipfel', valley: [.5, 35, .5], mountain: [120.5, 98, 80.5], summit: [123, 99, 85],
  nodes: [[.5, 40, .5], [63.5, 87, 42.5], [120.5, 103, 80.5]],
}
const { uphill, mountainArrival, period, headway } = cablewayTimetable(route)

test('four distinct cabins carry passengers along two separate strands', () => {
  const time = CABLEWAY_DWELL + uphill / 2
  const cars = [0, 1, 2, 3].map(car => cablewayFrame(route, time, car))
  const uphillCabin = cars.find(frame => !frame.station && !frame.descending)
  const downhillCabin = cars.find(frame => frame.descending && frame.progress !== undefined && frame.progress > 0 && frame.progress < 1)
  expect(new Set(cars.map(frame => frame.position.join(','))).size).toBe(4)
  expect(uphillCabin).toBeDefined()
  expect(downhillCabin).toBeDefined()
  const [x, , z] = downhillCabin!.position
  const offset = (80 * (x - .5) - 120 * (z - .5)) / Math.hypot(80, 120)
  expect(offset).toBeCloseTo(-4.4)
})

test('both terminal dwells use the island clock and positions are continuous at turnaround', () => {
  for (const [phase, end] of [[0, 'valley'], [mountainArrival, 'mountain'], [period, 'valley']] as const) {
    for (const delta of [0, CABLEWAY_DWELL - .001]) {
      const frame = cablewayFrame(route, phase + delta)
      expect(frame.station).toBe(end)
      expect(frame.position).toEqual(route[end])
    }
    const last = cablewayFrame(route, phase - .001), next = cablewayFrame(route, phase + CABLEWAY_DWELL + .001)
    expect(last.station).toBeUndefined()
    expect(next.station).toBeUndefined()
    for (const i of [0, 1, 2]) {
      expect(next.position[i]).toBeCloseTo(route[end][i], 5)
      expect(last.position[i]).toBeCloseTo(route[end][i], 5)
    }
  }
  expect(cablewayFrame(route, mountainArrival + CABLEWAY_DWELL + 3).descending).toBe(true)
})

test('entry requires an open door, a free seat and an unobstructed route from the signed platform', () => {
  const door = cablewayPlatform(route, 'valley')
  const board: CablewayAction = { type: 'cableway-board', line: 0, station: 'valley' }
  const peer: Peer = { id: 'a', name: 'A', avatar: 'runa', pose: { position: door, pitch: 0, yaw: 0 }, motion: 'Idle', strike: 0 }
  const args = { route, command: board, time: 0, peer, peers: [peer], clearLanding: () => true, read: () => Block.Air }
  const boarding = (position: Vec3) => cablewayBoarding({ ...args, peer: { ...peer, pose: { ...peer.pose, position } } })
  expect(boarding(route.mountain)).toBeUndefined()
  expect(boarding(door)).toMatchObject({ ride: { kind: 'cableway', line: 0, car: 0, seat: 0 }, position: cablewaySeat(cablewayFrame(route, 0), 0) })
  expect(cablewayBoarding({ ...args, time: CABLEWAY_DWELL + .1 })).toBe('Die Gondel ist unterwegs.')
  expect(cablewayBoarding({ ...args, read: () => Block.Stone })).toBe('Der Einstieg ist versperrt.')
  const peers = [0, 1, 2, 3].map(seat => ({ ...peer, ride: { kind: 'cableway' as const, line: 0, car: 0, seat } }))
  expect(cablewayBoarding({ ...args, peers: peers.slice(0, 3) })).toMatchObject({ ride: { seat: 3 } })
  expect(cablewayBoarding({ ...args, peers })).toBe('Diese Gondel ist voll.')
  expect(cablewayBoarding({ ...args, time: headway + .1, peers })).toMatchObject({ ride: { car: 3, seat: 0 } })
  const exit = { ...args, command: { type: 'cableway-exit' } as const, peer: peers[0] }
  expect(cablewayBoarding({ ...exit, time: 12 })).toBe('Aussteigen ist an der nächsten Seilbahnstation möglich.')
  expect(cablewayBoarding({ ...exit, time: mountainArrival })).toMatchObject({ position: cablewayPlatform(route, 'mountain') })
  expect(cablewayBoarding({ ...exit, time: mountainArrival, clearLanding: () => false })).toBe('Der Ausstieg ist versperrt.')
})

test('the normal use key hint follows arrivals and the protocol validates line and station', () => {
  const door = cablewayPlatform(route, 'valley', 2.25)
  expect(cablewayHint([route], door, 0)).toContain('R · Einsteigen')
  expect(cablewayHint([route], door, headway - 2.5)).toContain('Gondel in 3 s')
  expect(cablewayHint([route], door, headway + .1)).toContain('R · Einsteigen')
  expect(cablewayHint([route], route.summit, 0)).toBeUndefined()
  const message = { type: 'cableway-board', line: 0, station: 'mountain' }
  expect(readClientMessage(JSON.stringify(message))).toEqual(message)
  expect(readClientMessage(JSON.stringify({ ...message, station: 'summit' }))).toBe(null)
  expect(readClientMessage(JSON.stringify({ ...message, line: -1 }))).toBe(null)
})

test('the gondola stops a pedestrian from walking through its walls and leaves the platform clear', () => {
  const door = cablewayPlatform(route, 'valley')
  const obstacle = transitObstacle(undefined, [route], door, 0)
  expect(obstacle?.(door)).toBe(false)
  expect(obstacle?.(route.valley)).toBe(true)
  const time = headway + 1
  const next = transitObstacle(undefined, [route], door, time)
  expect(next?.(door)).toBe(false)
  expect(next?.(route.valley)).toBe(true)
})
