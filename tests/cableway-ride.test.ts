import { expect, test } from 'vitest'
import { cablewayBoarding } from '../server/cableway-boarding'
import { transitObstacle } from '../src/game/transit-obstacle'
import { cablewayHint } from '../src/game/cableway-travel'
import { readClientMessage, type Peer } from '../src/multiplayer/protocol'
import { Block } from '../src/world/block-ids'
import type { CablewayRoute } from '../src/world/cableway/route'
import { cablewayFrame, cablewayPlatform, cablewayRunningTime, cablewaySeat, CABLEWAY_DWELL, type CablewayAction } from '../src/world/cableway/service'
import type { Vec3 } from '../src/world/grid'

const route: CablewayRoute = {
  id: 0, name: 'Falkengipfel', valley: [.5, 35, .5], mountain: [120.5, 98, 80.5], summit: [123, 99, 85],
  nodes: [[.5, 40, .5], [63.5, 87, 42.5], [120.5, 103, 80.5]],
}
const half = CABLEWAY_DWELL + cablewayRunningTime(route)

test('both terminal dwells use the island clock and positions are continuous at turnaround', () => {
  for (const [phase, end] of [[0, 'valley'], [half, 'mountain'], [half * 2, 'valley']] as const) {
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
  expect(cablewayFrame(route, half + CABLEWAY_DWELL + 3).descending).toBe(true)
})

test('entry requires an open door, a free seat and an unobstructed route from the signed platform', () => {
  const door = cablewayPlatform(route, 'valley')
  const board: CablewayAction = { type: 'cableway-board', line: 0, station: 'valley' }
  const peer: Peer = { id: 'a', name: 'A', avatar: 'runa', pose: { position: door, pitch: 0, yaw: 0 }, motion: 'Idle', strike: 0 }
  const args = { route, command: board, time: 0, peer, peers: [peer], clearLanding: () => true, read: () => Block.Air }
  const boarding = (position: Vec3) => cablewayBoarding({ ...args, peer: { ...peer, pose: { ...peer.pose, position } } })
  expect(boarding(route.mountain)).toBeUndefined()
  expect(boarding(door)).toMatchObject({ ride: { kind: 'cableway', line: 0, seat: 0 }, position: cablewaySeat(route, 0, 0) })
  expect(cablewayBoarding({ ...args, time: 9 })).toBe('Die Gondel ist unterwegs.')
  expect(cablewayBoarding({ ...args, read: () => Block.Stone })).toBe('Der Einstieg ist versperrt.')
  const peers = [0, 1, 2, 3].map(seat => ({ ...peer, ride: { kind: 'cableway' as const, line: 0, seat } }))
  expect(cablewayBoarding({ ...args, peers: peers.slice(0, 3) })).toMatchObject({ ride: { seat: 3 } })
  expect(cablewayBoarding({ ...args, peers })).toBe('Diese Gondel ist voll.')
  const exit = { ...args, command: { type: 'cableway-exit' } as const, peer: peers[0] }
  expect(cablewayBoarding({ ...exit, time: 12 })).toBe('Aussteigen ist an der nächsten Seilbahnstation möglich.')
  expect(cablewayBoarding({ ...exit, time: half })).toMatchObject({ position: cablewayPlatform(route, 'mountain') })
  expect(cablewayBoarding({ ...exit, time: half, clearLanding: () => false })).toBe('Der Ausstieg ist versperrt.')
})

test('the normal use key hint follows arrivals and the protocol validates line and station', () => {
  const door = cablewayPlatform(route, 'valley')
  expect(cablewayHint([route], door, 0)).toContain('R · Gondel')
  expect(cablewayHint([route], door, 15)).toMatch(/Gondel in \d+ s/)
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
  expect(transitObstacle(undefined, [route], door, half)).toBeUndefined()
})
