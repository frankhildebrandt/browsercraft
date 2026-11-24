import { readFile } from 'node:fs/promises'
import { AnimationMixer, Box3, Color, Mesh, Raycaster, Vector3 } from 'three'
import type { Intersection } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { expect, test, vi } from 'vitest'
import { AVATARS, MOTIONS } from '../src/multiplayer/protocol'
import { Avatars } from '../src/render/avatars'
import * as models from '../src/render/models'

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

test.each(AVATARS)('$name closes both sculpted eyes in the shipped GLB', async ({ id }) => {
  const bytes = await readFile(new URL(`../public/characters/${id}.glb`, import.meta.url))
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
  const eye = scene.getObjectByName('Augenlider')
  if (!(eye instanceof Mesh)) throw new Error('Avatar is missing its eyelid mesh')
  const head = scene.getObjectByName('Kopf_Form')
  if (!(head instanceof Mesh)) throw new Error('Avatar is missing its head mesh')
  expect(eye.parent?.name).toBe('Kopf')
  expect(eye.morphTargetDictionary).toEqual({ Halb: 0, Geschlossen: 1 })
  expect(eye.morphTargetInfluences).toEqual([0, 0])
  const ray = new Raycaster()
  const white = new Color(0xeee6d7)
  const color = new Color()
  const visibleWhite = (side: number, view: Vector3) => {
    let samples = 0
    for (let i = 0; i <= 18; i++) {
      for (let j = 0; j <= 14; j++) {
        const point = new Vector3(side * (.040 + i * .004), .166 + j * .004, .145)
        const origin = eye.localToWorld(point.clone().add(view))
        const direction = eye.localToWorld(point).sub(origin).normalize()
        ray.set(origin, direction)
        const hit: Intersection | undefined = ray.intersectObjects([eye, head])[0]
        if (!hit?.face || hit.object !== eye) continue
        color.fromBufferAttribute(eye.geometry.attributes.color, hit.face.a)
        if (Math.abs(color.r - white.r) + Math.abs(color.g - white.g) + Math.abs(color.b - white.b) < .03) samples++
      }
    }
    return samples
  }
  for (const view of [new Vector3(0, 0, 1), new Vector3(1, .11, 1)]) {
    for (const side of [-1, 1]) {
      const weights = eye.morphTargetInfluences!
      weights[0] = weights[1] = 0
      const open = visibleWhite(side, view)
      expect(open).toBeGreaterThan(8)
      weights[0] = 1
      const half = visibleWhite(side, view)
      expect(half).toBeGreaterThan(0)
      expect(half).toBeLessThan(open)
      weights[0] = 0
      weights[1] = 1
      expect(visibleWhite(side, view)).toBe(0)
    }
  }
})

test('a classic avatar blinks while changing motion and leaves the cached model open', async () => {
  const bytes = await readFile(new URL('../public/characters/runa.glb', import.meta.url))
  const asset = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
  const load = vi.spyOn(models, 'loadModel').mockResolvedValue(asset)
  try {
    const avatars = new Avatars()
    const pose = { position: [0, 0, 0] as [number, number, number], yaw: 0, pitch: 0 }
    const frame = { avatar: 'runa' as const, pose, motion: 'Idle' as const, strike: 0 }
    avatars.setLocal(frame)
    await Promise.resolve()
    const eye = avatars.object.getObjectByName('Augenlider') as Mesh
    const cachedEye = asset.scene.getObjectByName('Augenlider') as Mesh
    expect(eye?.morphTargetInfluences).toEqual([0, 0])
    avatars.update(1.2, new Vector3())
    avatars.setLocal({ ...frame, motion: 'Run' })
    avatars.update(1.12, new Vector3())
    expect(eye.morphTargetInfluences![1]).toBeCloseTo(1)
    expect(cachedEye.morphTargetInfluences).toEqual([0, 0])
    avatars.update(.3, new Vector3())
    expect(eye.morphTargetInfluences).toEqual([0, 0])
  } finally {
    load.mockRestore()
  }
})
