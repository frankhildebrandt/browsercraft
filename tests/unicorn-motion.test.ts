import { expect, test } from 'vitest'
import { angleDifference } from 'slop3.js/animation/interpolation'
import { unicornPose } from '../src/game/unicorn-motion'
import { UnicornMind } from '../src/game/unicorn-mind'
import { Block } from '../src/world/block-ids'
import { UNKNOWN } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'

const from: Vec3 = [-12.5, 28, -3.5]
const pasture = { from, to: [-12.5, 28, .5] as Vec3, seed: 91741 }

test.each([
  [0, 4], [4, 0], [0, -4], [-4, 0],
])('a unicorn stays on its checked pasture and faces both directions of travel (%i, %i)', (dx, dz) => {
  const to: Vec3 = [from[0] + dx, from[1], from[2] + dz]
  const strip = { ...pasture, to }
  let forward = false, backward = false, grazed = false, rested = false
  let previous = unicornPose(strip, 0)
  for (let i = 1; i <= 800; i++) {
    const pose = unicornPose(strip, i / 20)
    const [x, y, z] = pose.position
    expect(y).toBe(from[1])
    expect(x).toBeGreaterThanOrEqual(Math.min(from[0], to[0]))
    expect(x).toBeLessThanOrEqual(Math.max(from[0], to[0]))
    expect(z).toBeGreaterThanOrEqual(Math.min(from[2], to[2]))
    expect(z).toBeLessThanOrEqual(Math.max(from[2], to[2]))
    const stepX = x - previous.position[0], stepZ = z - previous.position[2]
    const distance = Math.hypot(stepX, stepZ)
    expect(distance).toBeLessThan(.19)
    expect(Math.cos(pose.yaw - previous.yaw)).toBeGreaterThan(.98)
    if (distance > .002) {
      expect(-Math.sin(pose.yaw) * stepX - Math.cos(pose.yaw) * stepZ).toBeCloseTo(distance, 8)
      expect(pose.graze).toBe(0)
      expect(pose.walk).toBeGreaterThan(0)
      if (stepX * dx + stepZ * dz > 0) forward = true
      else backward = true
    }
    if (pose.graze === 1 && pose.walk === 0 && distance === 0) grazed = true
    if (pose.graze === 0 && pose.walk === 0 && distance === 0) rested = true
    previous = pose
  }
  expect([forward, backward, grazed, rested]).toEqual([true, true, true, true])
})

test('clients arriving at different times see the same feet, gaze and leg cycle', () => {
  const times = [-5, 14.3, 92, 864123.4]
  const forward = times.map(time => unicornPose(pasture, time))
  const reverse = [...times].reverse().map(time => unicornPose(pasture, time)).reverse()
  expect(reverse).toEqual(forward)
  expect(times.map(time => unicornPose({ ...pasture, seed: 7 }, time))).not.toEqual(forward)
})

const field = { from: [0, 28, 0] as Vec3, to: [0, 28, 3] as Vec3, seed: 91741,
  bounds: { minX: -6, maxX: 6, minZ: -6, maxZ: 6 } }
const person: Vec3 = [6, 28, -5]
const distance = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2])

test('a free unicorn visits both sides of a clearing, walking, trotting and grazing', () => {
  const poses = Array.from({ length: 600 }, (_, i) => unicornPose(field, i / 8))
  const xs = poses.map(p => p.position[0])
  expect(Math.min(...xs)).toBeLessThan(-2)
  expect(Math.max(...xs)).toBeGreaterThan(2)
  expect(poses.some(p => p.graze === 1)).toBe(true)
  expect(poses.some(p => p.walk > .8 && p.gait === 0)).toBe(true)
  expect(poses.some(p => p.gait > .8)).toBe(true)
  for (const { position: [x, y, z] } of poses) {
    expect(Math.max(Math.abs(x), Math.abs(z))).toBeLessThanOrEqual(6)
    expect(y).toBe(28)
  }
})

test('only some long runs across open ground break into a faster canter', () => {
  const narrow = { ...field, bounds: { ...field.bounds, minX: 0, maxX: 0 } }
  const short = { ...field, bounds: { minX: -1, maxX: 1, minZ: 0, maxZ: 3 } }
  const runs: number[] = []
  let peakGait = 0, peakTrotSpeed = 0, peakCanterSpeed = 0, confinedGait = 0
  let previous = unicornPose(field, 0)
  for (let tick = 1; tick <= 6000; tick++) {
    const time = tick / 20
    const pose = unicornPose(field, time)
    const speed = 20 * distance(previous.position, pose.position)
    if (pose.gait > .1) peakGait = Math.max(peakGait, pose.gait)
    else if (peakGait > 0) { runs.push(peakGait); peakGait = 0 }
    if (pose.gait > 1.8) peakCanterSpeed = Math.max(peakCanterSpeed, speed)
    else if (pose.gait > .8 && pose.gait <= 1) peakTrotSpeed = Math.max(peakTrotSpeed, speed)
    confinedGait = Math.max(confinedGait, unicornPose(narrow, time).gait, unicornPose(short, time).gait)
    previous = pose
  }
  const canters = runs.filter(gait => gait > 1.9)
  expect(canters.length).toBeGreaterThan(0)
  expect(runs.filter(gait => gait > .95 && gait <= 1).length).toBeGreaterThan(canters.length)
  expect(Math.max(...canters)).toBeLessThanOrEqual(2)
  expect(peakTrotSpeed).toBeGreaterThan(3.5)
  expect(peakCanterSpeed).toBeGreaterThan(peakTrotSpeed + 1)
  expect(confinedGait).toBeLessThanOrEqual(1)
})

test('a curious unicorn turns its head, trots over and stops facing its visitor', () => {
  const mind = new UnicornMind()
  const poses = Array.from({ length: 160 }, (_, i) => mind.update(field, i / 20, [person]))
  const last = poses[poses.length - 1]
  expect(poses.some(p => Math.abs(p.lookYaw) > .3)).toBe(true)
  expect(poses.some(p => p.gait > .7)).toBe(true)
  expect(poses.every(p => p.gait <= 1)).toBe(true)
  expect(distance(last.position, person)).toBeCloseTo(2.7)
  expect(last.walk).toBeCloseTo(0)
  expect(last.graze).toBe(0)
  expect(Math.abs(angleDifference(last.yaw, Math.atan2(last.position[0] - person[0], last.position[2] - person[2])))).toBeLessThan(.01)
  for (let i = 1; i < poses.length; i++) {
    expect(distance(poses[i - 1].position, poses[i].position)).toBeLessThan(.16)
    expect(distance(poses[i].position, person)).toBeGreaterThanOrEqual(2.7 - 1e-8)
  }
})

test('a wall, unloaded terrain or a visitor high above the pasture leaves the free route undisturbed', () => {
  for (const wall of [Block.Stone, UNKNOWN]) {
    const mind = new UnicornMind()
    const blocked = (x: number) => x === 3 ? wall : Block.Air
    const pose = mind.update(field, 0, [person, [0, 50, 0]], blocked)
    expect(mind.engaged).toBe(false)
    expect(pose).toEqual(unicornPose(field, 0))
    mind.update(field, .5, [person], () => Block.Air)
    expect(mind.engaged).toBe(true)
  }
})

test('visitor ordering leaves shared attention unchanged, then the animal returns to the current roaming pose', () => {
  const first = new UnicornMind(), second = new UnicornMind()
  const visitors: Vec3[] = [person, [-6, 28, -5]]
  for (let i = 0; i < 280; i++) {
    const a = first.update(field, i / 20, visitors)
    const b = second.update(field, i / 20, [visitors[1], visitors[0]])
    expect(b).toEqual(a)
  }
  let pose = first.update(field, 14, [])
  for (let i = 281; i <= 800; i++) {
    const next = first.update(field, i / 20, [])
    expect(distance(next.position, pose.position)).toBeLessThan(.2)
    pose = next
  }
  expect(first.engaged).toBe(false)
  expect(pose).toEqual(unicornPose(field, 40))
})

test('a familiar visitor can watch the animal go back to grazing before it approaches again', () => {
  const mind = new UnicornMind()
  let visits = 0, visiting = false, grazed = false
  for (let i = 0; i < 1400; i++) {
    const pose = mind.update(field, i / 20, [person])
    if (mind.engaged && !visiting) visits++
    if (visits > 0 && !mind.engaged && pose.graze > .9) grazed = true
    visiting = mind.engaged
  }
  expect(visits).toBeGreaterThan(1)
  expect(grazed).toBe(true)
})

test('a shrinking clearing keeps returning hooves on safe ground throughout the final turn', () => {
  const mind = new UnicornMind()
  const before = { ...field, seed: 0 }
  const changed = { ...before, bounds: { ...before.bounds, maxX: 0, minZ: -4 } }
  let pose = unicornPose(before, 0)
  for (let tick = 0; tick <= 240; tick++) {
    pose = mind.update(before, tick / 20, tick < 160 ? [person] : [])
  }
  // The hooves just crossed to the safe side. The final turn started on the removed eastern strip.
  expect(mind.engaged).toBe(true)
  expect(pose.position[0]).toBeLessThanOrEqual(0)
  for (let tick = 241; tick <= 275; tick++) {
    pose = mind.update(changed, tick / 20, [])
    expect(pose.position[0]).toBeLessThanOrEqual(changed.bounds.maxX)
    expect(pose.position[2]).toBeGreaterThanOrEqual(changed.bounds.minZ)
  }
})
