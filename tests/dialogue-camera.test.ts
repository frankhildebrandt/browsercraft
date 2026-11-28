import { expect, test } from 'vitest'
import { DIALOGUE_ZOOM, DialogueCamera, gazeAt } from '../src/game/dialogue/dialogue-camera'
import { viewDirection } from '../src/game/player'
import type { Pose } from '../src/game/player'
import type { Vec3 } from '../src/world/grid'

test('the gaze toward a point looks along the view direction of a player pose', () => {
  const eye: Vec3 = [2, 41.6, -3]
  const target: Vec3 = [-4, 40, 5]
  const gaze = gazeAt(eye, target)
  const direction = viewDirection(gaze, [0, 0, 0])
  const toward = target.map((value, axis) => value - eye[axis])
  const length = Math.hypot(...toward)
  direction.forEach((value, axis) => expect(value).toBeCloseTo(toward[axis] / length, 6))
})

test('during a dialogue the view turns the short way to the speaker and zooms in, and the zoom eases back after', () => {
  const camera = new DialogueCamera()
  const pose: Pose = { position: [0, 40, 0], yaw: 3, pitch: -.4 }
  const eye: Vec3 = [0, 41.6, 0]
  const npc: Vec3 = [0, 40, 3]
  const target = gazeAt(eye, [0, 41.45, 3])
  camera.step(1 / 60, pose, eye, npc)
  expect(pose.yaw).toBeGreaterThan(3)
  for (let frame = 0; frame < 180; frame++) camera.step(1 / 60, pose, eye, npc)
  expect(Math.cos(pose.yaw - target.yaw)).toBeCloseTo(1, 4)
  expect(pose.pitch).toBeCloseTo(target.pitch, 3)
  expect(camera.zoom).toBeCloseTo(DIALOGUE_ZOOM, 3)
  const settled = { ...pose }
  for (let frame = 0; frame < 240; frame++) camera.step(1 / 60, pose, eye)
  expect(camera.zoom).toBe(1)
  expect(pose).toEqual(settled)
})
