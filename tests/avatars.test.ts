import { readFile } from 'node:fs/promises'
import { AnimationMixer, Mesh } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { expect, test } from 'vitest'
import { AVATARS, MOTIONS } from '../src/multiplayer/protocol'

test.each(AVATARS)('$name has all locomotion and tool animations in the shipped GLB', async ({ id }) => {
  const bytes = await readFile(new URL(`../public/characters/${id}.glb`, import.meta.url))
  const { scene, animations } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
  expect(animations.map(clip => clip.name)).toEqual(expect.arrayContaining([...MOTIONS, 'Work', 'Row']))
  const head = scene.getObjectByName('Kopf_Form')
  if (!(head instanceof Mesh)) throw new Error('Avatar is missing its head mesh')
  expect(head.geometry.hasAttribute('color')).toBe(true)
  const normals = head.geometry.getAttribute('normal')
  for (let index = 0; index < normals.count; index++) {
    const alignment = Math.max(Math.abs(normals.getX(index)), Math.abs(normals.getY(index)), Math.abs(normals.getZ(index)))
    expect(alignment).toBeGreaterThan(.999)
  }
  const walk = animations.find(clip => clip.name === 'Walk')!
  const leg = scene.getObjectByName('Bein_right')!
  const mixer = new AnimationMixer(scene)
  mixer.clipAction(walk).play()
  mixer.update(0)
  const original = leg.quaternion.clone()
  mixer.update(walk.duration / 4)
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
})
