import { expect, test } from 'vitest'
import { unicornSample, UnicornSnapshots } from '../src/game/unicorn-snapshots'
import type { UnicornPose } from '../src/game/unicorn-motion'
import type { UnicornPasture } from '../src/world/unicorn-habitats'

const pasture: UnicornPasture = { id: '0,0', variant: 'snow', seed: 1, from: [2.5, 50, 3.5], to: [6.5, 50, 3.5],
  bounds: { minX: 2.5, maxX: 7.5, minZ: 2.5, maxZ: 6.5 } }
const grazing: UnicornPose = { position: [...pasture.from], yaw: 3.1, walk: 0, gait: 0, graze: 1, stride: 6.2, lookYaw: .3 }
const curious: UnicornPose = { position: [4.5, 50, 4.5], yaw: -3.1, walk: 1, gait: .5, graze: 0, stride: .1, lookYaw: -.1 }

test('a late observer receives the current encounter and blends position, gaze and leg phase between ticks', () => {
  const snapshots = new UnicornSnapshots()
  snapshots.receive(10, [unicornSample(pasture, grazing)])
  expect(snapshots.pose(pasture, 10)).toMatchObject(grazing)
  snapshots.receive(10.05, [unicornSample(pasture, curious)])
  const mid = snapshots.pose(pasture, 10.075)!
  expect(mid.position[0]).toBeCloseTo(3.5)
  expect(mid.position[2]).toBeCloseTo(4)
  expect(Math.cos(mid.yaw)).toBeCloseTo(-1)
  expect(Math.cos(mid.stride)).toBeCloseTo(1)
  expect(mid.graze).toBeCloseTo(.5)
  expect(mid.gait).toBeCloseTo(.25)
  expect(mid.lookYaw).toBeCloseTo(.1)
  snapshots.receive(10.1)
  expect(snapshots.pose(pasture, 10.1)).toBeUndefined()
})

test('terrain changes cannot apply a visitor pose to a different or newly obstructed pasture', () => {
  const snapshots = new UnicornSnapshots()
  snapshots.receive(3, [unicornSample(pasture, curious)])
  expect(snapshots.pose({ ...pasture, from: [3.5, 50, 3.5] }, 3)).toBeUndefined()
  expect(snapshots.pose({ ...pasture, variant: 'summit' }, 3)).toBeUndefined()
  expect(snapshots.pose({ ...pasture, bounds: { ...pasture.bounds!, maxX: 3.5 } }, 3)).toBeUndefined()
})
