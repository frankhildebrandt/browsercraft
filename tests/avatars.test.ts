import { readFile } from 'node:fs/promises'
import { AnimationMixer, Box3, Mesh, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { expect, test } from 'vitest'
import { AVATARS, MOTIONS } from '../src/multiplayer/protocol'

test.each(AVATARS)('$name has all locomotion and tool animations in the shipped GLB', async ({ id }) => {
  const bytes = await readFile(new URL(`../public/characters/${id}.glb`, import.meta.url))
  const { scene, animations } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
  expect(animations.map(clip => clip.name).sort()).toEqual([...MOTIONS, 'Work', 'Row'].sort())
  const head = scene.getObjectByName('Kopf_Form')
  if (!(head instanceof Mesh)) throw new Error('Avatar is missing its head mesh')
  expect(head.geometry.hasAttribute('color')).toBe(true)
  const normals = head.geometry.getAttribute('normal')
  let beveled = 0
  for (let index = 0; index < normals.count; index++) {
    const alignment = Math.max(Math.abs(normals.getX(index)), Math.abs(normals.getY(index)), Math.abs(normals.getZ(index)))
    if (alignment < .96) beveled++
  }
  expect(beveled).toBeGreaterThan(normals.count * .25)
  const walk = animations.find(clip => clip.name === 'Walk')!
  const leg = scene.getObjectByName('Bein_right')!
  const mixer = new AnimationMixer(scene)
  mixer.clipAction(walk).play()
  mixer.update(0)
  const original = leg.quaternion.clone()
  mixer.update(walk.duration / 2)
  expect(leg.quaternion.angleTo(original)).toBeGreaterThan(.2)
  const row = animations.find(clip => clip.name === 'Row')!
  mixer.stopAllAction()
  mixer.clipAction(row).play()
  mixer.update(0)
  expect(scene.getObjectByName('Koerper')!.position.y).toBeLessThan(-.35)
  const arm = scene.getObjectByName('Arm_right')!
  const catchPose = arm.quaternion.clone()
  mixer.update(row.duration / 4)
  expect(arm.quaternion.angleTo(catchPose)).toBeGreaterThan(.2)
  const seatedLeg = leg.quaternion.clone()
  mixer.stopAllAction()
  mixer.clipAction(animations.find(clip => clip.name === 'Idle')!).play()
  mixer.update(0)
  expect(scene.getObjectByName('Koerper')!.position.y).toBeGreaterThan(-.07)
  expect(leg.quaternion.angleTo(seatedLeg)).toBeGreaterThan(.7)
})

test.each(AVATARS)('$name walks through heel contact and toe push-off in the shipped GLB', async ({ id }) => {
  const bytes = await readFile(new URL(`../public/characters/${id}.glb`, import.meta.url))
  const { scene, animations } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
  const walk = animations.find(clip => clip.name === 'Walk')!
  const foot = scene.getObjectByName('Fuss_left')!
  expect(foot).toBeDefined()
  const mixer = new AnimationMixer(scene)
  mixer.clipAction(walk).play()
  const sample = (phase: number) => {
    mixer.setTime(phase * walk.duration)
    const pitch = foot.localToWorld(new Vector3(0, 0, .25)).y - foot.getWorldPosition(new Vector3()).y
    expect(Math.abs(new Box3().setFromObject(foot, true).min.y)).toBeLessThan(.030)
    return pitch
  }

  expect(sample(0)).toBeGreaterThan(.035)
  expect(Math.abs(sample(.27))).toBeLessThan(.017)
  expect(sample(.56)).toBeLessThan(-.045)
})
