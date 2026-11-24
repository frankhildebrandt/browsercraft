import { AnimationMixer, Box3, Mesh, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { changeFolk, defaultAppearance, encodeAppearance } from '../src/characters/appearance'
import { folk } from '../src/characters/catalog'
import { emptyGear, gearSlots } from '../src/characters/wardrobe'
import { Avatars } from '../src/render/avatars'
import { characterModel, disposeCharacter } from '../src/render/characters/character-model'
import { characterMotionClip, characterMotions } from '../src/render/characters/character-motion'
import { characterHead } from '../src/render/characters/head'

test('each folk has a visible body and face difference with all customization choices held equal', () => {
  const avatar = defaultAppearance()
  for (const slot of gearSlots) avatar.gear[slot] = emptyGear()
  Object.assign(avatar.features, { hair: 0, beard: 0, eyes: 4, mouth: 4, markings: 0 })
  for (const index of folk.keys()) {
    changeFolk(avatar, index)
    avatar.features.presentation = 0
    const masculineFace = characterHead(avatar)
    const man = characterModel(avatar)
    avatar.features.presentation = 1
    const feminineFace = characterHead(avatar)
    const woman = characterModel(avatar)
    expect(masculineFace.jawWidth / feminineFace.jawWidth).toBeGreaterThan(1.30)
    expect(masculineFace.depth / feminineFace.depth).toBeGreaterThan(1.08)
    const shoulder = (model: typeof man) => model.getObjectByName('Arm_right')!.position.x
    const hip = (model: typeof man) => model.getObjectByName('Bein_right')!.position.x
    expect(shoulder(man) / shoulder(woman)).toBeGreaterThan(1.20)
    expect(hip(woman) / hip(man)).toBeGreaterThan(1.12)
    const headMesh = (model: typeof man) => model.getObjectByName('Kopf')!.children.find(part => part instanceof Mesh)!
    expect(new Box3().setFromObject(headMesh(man)).equals(new Box3().setFromObject(headMesh(woman)))).toBe(false)
    disposeCharacter(man)
    disposeCharacter(woman)
  }
})

test('all 32 movement profiles produce distinct, finite clips for all eight movements', () => {
  const avatar = defaultAppearance()
  const shapes = new Map(characterMotions.map(motion => [motion, new Set<string>()]))
  for (const index of folk.keys()) {
    for (const presentation of [0, 1]) {
      Object.assign(avatar.features, { folk: index, presentation })
      for (const motion of characterMotions) {
        const clip = characterMotionClip(avatar, motion)
        expect(clip.name).toBe(motion)
        expect(clip.duration).toBeGreaterThan(.25)
        expect(clip.tracks.every(track => track.validate())).toBe(true)
        shapes.get(motion)!.add(clip.tracks.map(track => track.values.join(',')).join('|'))
      }
    }
  }
  for (const [motion, profiles] of shapes) expect(profiles.size, motion).toBe(32)
})

test('walking leads with the stepping hip and rotates the shoulders in opposition', () => {
  const avatar = defaultAppearance()
  const model = characterModel(avatar)
  const mixer = new AnimationMixer(model)
  const walk = characterMotionClip(avatar, 'Walk')
  mixer.clipAction(walk).play()
  const forward = (name: string) => model.getObjectByName(name)!.getWorldPosition(new Vector3()).z
  const leftLead = (name: string) => forward(`${name}_left`) - forward(`${name}_right`)

  mixer.update(0)
  expect(leftLead('Bein')).toBeGreaterThan(.005)
  expect(leftLead('Arm')).toBeLessThan(-.005)
  mixer.update(walk.duration / 2)
  expect(leftLead('Bein')).toBeLessThan(-.005)
  expect(leftLead('Arm')).toBeGreaterThan(.005)
  disposeCharacter(model)
})

test('walking transfers weight onto the planted leg and rises out of double support', () => {
  const avatar = defaultAppearance()
  const model = characterModel(avatar)
  const mixer = new AnimationMixer(model)
  const walk = characterMotionClip(avatar, 'Walk')
  mixer.clipAction(walk).play()
  const hip = (side: string) => model.getObjectByName(`Bein_${side}`)!.getWorldPosition(new Vector3())
  const pelvis = () => hip('left').add(hip('right')).multiplyScalar(.5)

  mixer.update(0)
  const heelStrike = pelvis()
  mixer.update(walk.duration / 4)
  const leftSupport = pelvis()
  expect(leftSupport.x).toBeLessThan(heelStrike.x - .01)
  expect(leftSupport.y).toBeGreaterThan(heelStrike.y + .02)
  mixer.update(walk.duration / 2)
  const rightSupport = pelvis()
  expect(rightSupport.x).toBeGreaterThan(heelStrike.x + .01)
  expect(rightSupport.y).toBeGreaterThan(heelStrike.y + .02)
  disposeCharacter(model)
})

test('the walking boot rolls from heel to toe while its sole stays on the ground', () => {
  const avatar = defaultAppearance()
  const model = characterModel(avatar)
  const mixer = new AnimationMixer(model)
  const walk = characterMotionClip(avatar, 'Walk')
  mixer.clipAction(walk).play()
  const boot = model.getObjectByName('Fuss_left')!
  expect(boot).toBeDefined()
  const sample = (phase: number) => {
    mixer.setTime(walk.duration * phase)
    const rise = boot.localToWorld(new Vector3(0, 0, .25)).y - boot.getWorldPosition(new Vector3()).y
    const sole = new Box3().setFromObject(boot, true).min.y
    expect(Math.abs(sole)).toBeLessThan(.023)
    return rise
  }

  expect(sample(0)).toBeGreaterThan(.035)
  expect(Math.abs(sample(.28))).toBeLessThan(.018)
  expect(sample(.59)).toBeLessThan(-.060)
  disposeCharacter(model)
})

test('the running shoe pushes off from the toe and clears the ground during recovery', () => {
  const avatar = defaultAppearance()
  const model = characterModel(avatar)
  const mixer = new AnimationMixer(model)
  const run = characterMotionClip(avatar, 'Run')
  mixer.clipAction(run).play()
  const foot = model.getObjectByName('Fuss_left')!
  const sole = () => {
    foot.updateWorldMatrix(true, false)
    return new Box3().setFromObject(foot, true).min.y
  }
  const orientation = () => foot.localToWorld(new Vector3(0, 0, .25)).y - foot.getWorldPosition(new Vector3()).y

  mixer.setTime(run.duration * .40)
  expect(orientation()).toBeLessThan(-.095)
  expect(Math.abs(sole())).toBeLessThan(.023)
  mixer.setTime(run.duration * .65)
  expect(sole()).toBeGreaterThan(.10)
  disposeCharacter(model)
})

test('idle breathing moves the chest relative to the pelvis', () => {
  const avatar = defaultAppearance()
  const model = characterModel(avatar)
  const mixer = new AnimationMixer(model)
  const idle = characterMotionClip(avatar, 'Idle')
  mixer.clipAction(idle).play()
  const shoulder = (side: string) => model.getObjectByName(`Arm_${side}`)!.getWorldPosition(new Vector3())
  const torso = model.getObjectByName('Koerper')!
  const chestDepth = () => torso.worldToLocal(shoulder('left').add(shoulder('right')).multiplyScalar(.5)).z

  mixer.update(idle.duration / 4)
  const inhale = chestDepth()
  mixer.update(idle.duration / 2)
  expect(inhale - chestDepth()).toBeGreaterThan(.012)
  disposeCharacter(model)
})

test('reef swimming uses synchronous arm strokes and the generic stroke alternates arms', () => {
  const avatar = defaultAppearance()
  function arms(folkIndex: number) {
    changeFolk(avatar, folkIndex)
    const model = characterModel(avatar)
    const mixer = new AnimationMixer(model)
    const swim = characterMotionClip(avatar, 'Swim')
    mixer.clipAction(swim).play()
    mixer.update(swim.duration / 4)
    const forward = (name: string) => new Vector3(0, -1, 0).applyQuaternion(model.getObjectByName('Arm_' + name)!.quaternion).z
    const agreement = Math.abs(forward('left') - forward('right'))
    disposeCharacter(model)
    return agreement
  }
  expect(arms(11)).toBeLessThan(.001)
  expect(arms(0)).toBeGreaterThan(.20)
})

test('local custom avatars animate immediately, including rowing and a strike with the right hand', () => {
  const avatar = defaultAppearance()
  changeFolk(avatar, 10)
  const avatars = new Avatars()
  const frame = { avatar: encodeAppearance(avatar), pose: { position: [0, 0, 0], yaw: 0, pitch: 0 }, motion: 'Run', strike: 0 } as const
  const eye = new Vector3()
  const update = (seconds: number) => avatars.update(seconds, eye)
  avatars.setLocal({ ...frame, pose: { ...frame.pose, position: [...frame.pose.position] } })
  update(.14)
  const leg = avatars.object.getObjectByName('Bein_left')!
  const from = leg.quaternion.clone()
  update(.18)
  expect(leg.quaternion.angleTo(from)).toBeGreaterThan(.25)

  const pose = { ...frame.pose, position: [0, 0, 0] as [number, number, number] }
  avatars.setLocal({ ...frame, pose, motion: 'Row' })
  update(.20)
  expect(avatars.object.getObjectByName('Koerper')!.position.y).toBeLessThan(-.28)
  avatars.setLocal({ ...frame, pose, motion: 'Idle', strike: 1 })
  update(.15)
  const tool = avatars.object.getObjectByName('Arm_left')!
  const balance = avatars.object.getObjectByName('Arm_right')!
  expect(tool.quaternion.angleTo(balance.quaternion)).toBeGreaterThan(1.30)
  update(.45)
  update(.20)
  expect(tool.quaternion.angleTo(balance.quaternion)).toBeLessThan(.5)
})
