import { AnimationMixer, Color, Mesh, Raycaster, SkinnedMesh, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { decodeAppearance, defaultAppearance, encodeAppearance } from '../src/characters/appearance'
import { bodyGearPiece } from '../src/characters/body-gear-catalog'
import { dyes } from '../src/characters/catalog'
import { emptyGear } from '../src/characters/wardrobe'
import { characterModel, disposeCharacter } from '../src/render/characters/character-model'
import { characterMotionClip } from '../src/render/characters/character-motion'
import { HandModel } from '../src/render/hand-model'

const chest = { piece: bodyGearPiece('chest', 'wrapCoat'), primary: 23, secondary: 21, trim: 8, pattern: 3 }
const glove = { piece: bodyGearPiece('hands', 'gripGlove'), primary: 6, secondary: 5, trim: 9, pattern: 0 }
const leather = { piece: bodyGearPiece('wrists', 'buckleCuff'), primary: 13, secondary: 30, trim: 9, pattern: 6 }

function hasSwatch(mesh: Mesh, swatch: number) {
  const colors = mesh.geometry.attributes.color
  const expected = new Color(swatch), actual = new Color()
  for (let i = 0; i < colors.count; i++) {
    actual.fromBufferAttribute(colors, i)
    if (Math.abs(actual.r - expected.r) + Math.abs(actual.g - expected.g) + Math.abs(actual.b - expected.b) < .0001) return true
  }
  return false
}

function textile(model: ReturnType<typeof characterModel>, side = 'left') {
  const sleeve = model.getObjectByName(`Stoffaermel_${side}`)
  expect(sleeve).toBeInstanceOf(SkinnedMesh)
  return sleeve as SkinnedMesh
}

test.each([0, 6])('a continuous sleeve bends between the existing arm bones on build %i', body => {
  const appearance = defaultAppearance('taro')
  appearance.features.body = body
  appearance.gear.chest = chest
  appearance.gear.rightHand = glove
  const model = characterModel(appearance)
  for (const side of ['left', 'right']) {
    const sleeve = textile(model, side)
    expect(sleeve.skeleton.bones.map(bone => bone.name)).toEqual([`Arm_${side}`, `Unterarm_${side}`])
    const { position, normal, skinWeight } = sleeve.geometry.attributes
    const points = { shoulder: -1, elbow: -1, cuff: -1 }
    let roundedVertices = 0
    for (let i = 0; i < position.count; i++) {
      const weight = skinWeight.getY(i)
      expect(skinWeight.getX(i) + weight).toBeCloseTo(1)
      if (weight === 0 && position.getY(i) > .01) points.shoulder = i
      if (weight > .42 && weight < .58 && position.getZ(i) < -.05) points.elbow = i
      if (weight === 1 && position.getY(i) < -.335) points.cuff = i
      if (Math.max(Math.abs(normal.getX(i)), Math.abs(normal.getY(i)), Math.abs(normal.getZ(i))) < .98) roundedVertices++
    }
    expect(roundedVertices).toBeGreaterThan(350)
    expect(Math.min(...Object.values(points))).toBeGreaterThanOrEqual(0)
    const mixer = new AnimationMixer(model)
    const bound = new Vector3(), posed = new Vector3()
    for (const [motion, phase] of [['Idle', .12], ['Row', .25], ['Work', .35], ['Work', .59]] as const) {
      const clip = characterMotionClip(appearance, motion)
      mixer.clipAction(clip).play()
      mixer.setTime(clip.duration * phase)
      model.updateMatrixWorld(true)
      const [shoulder, elbow] = sleeve.skeleton.bones
      for (const vertex of Object.values(points)) {
        bound.fromBufferAttribute(position, vertex)
        const forearm = elbow.localToWorld(bound.clone().sub(elbow.position))
        const expected = shoulder.localToWorld(bound.clone()).lerp(forearm, skinWeight.getY(vertex))
        expect(sleeve.localToWorld(sleeve.getVertexPosition(vertex, posed)).distanceTo(expected)).toBeLessThan(.0002)
      }
      mixer.stopAllAction()
    }
  }
  disposeCharacter(model)
})

test('the base shirt dye and wrap coat motif reach the cloth without changing the gear codes', () => {
  const appearance = defaultAppearance()
  appearance.gear.chest = emptyGear()
  appearance.baseClothing.shirt = 27
  const plain = characterModel(appearance)
  expect(hasSwatch(textile(plain), dyes[26][1])).toBe(true)
  appearance.gear.chest = chest
  const a = characterModel(appearance)
  const sleeve = textile(a)
  for (const dye of [chest.primary, chest.secondary, chest.trim]) expect(hasSwatch(sleeve, dyes[dye][1])).toBe(true)
  appearance.gear.chest = { ...chest, pattern: 5 }
  const b = characterModel(appearance)
  expect(textile(b).geometry.attributes.position.array).not.toEqual(sleeve.geometry.attributes.position.array)
  appearance.gear.rightWrist = leather
  expect(chest.piece).toBe(7)
  expect(leather.piece).toBe(8)
  expect(decodeAppearance(encodeAppearance(appearance))).toEqual(appearance)
  for (const model of [plain, a, b]) disposeCharacter(model)
})

test('the molded leather cuff shares dyes and rounded leather panels across world and tool views', () => {
  const appearance = defaultAppearance('taro')
  Object.assign(appearance.gear, { chest, rightHand: glove, rightWrist: leather, leftWrist: emptyGear() })
  const model = characterModel(appearance)
  const wrist = model.getObjectByName('Unterarm_left')!.children.find(child => child instanceof Mesh)!
  const view = new HandModel()
  const avatar = encodeAppearance(appearance)
  view.style(avatar, 'grip')
  const ego = view.object.getObjectByName('Unterarm')!.children[0] as Mesh
  for (const part of [wrist, ego]) {
    for (const dye of [leather.primary, leather.secondary, leather.trim]) expect(hasSwatch(part, dyes[dye][1])).toBe(true)
    expect(part.geometry.attributes.position.count).toBeGreaterThan(1200)
  }
  expect(hasSwatch(ego, dyes[chest.primary][1])).toBe(true)
  view.style(avatar, 'rest')
  expect(view.object.getObjectByName('Unterarm')!.children[0]).toBe(ego)
  disposeCharacter(model)
})

test.each([0, 6])('the sleeve tucks below leather and scale wrist gear during a deep bend on build %i', body => {
  const appearance = defaultAppearance('taro')
  appearance.features.body = body
  appearance.gear.chest = chest
  appearance.gear.rightHand = glove
  const ray = new Raycaster()
  for (const piece of [leather.piece, bodyGearPiece('wrists', 'scaleCuff')]) {
    appearance.gear.rightWrist = { ...leather, piece }
    const model = characterModel(appearance)
    const sleeve = textile(model)
    const clip = characterMotionClip(appearance, 'Row')
    const mixer = new AnimationMixer(model)
    mixer.clipAction(clip).play()
    mixer.setTime(clip.duration * .25)
    model.updateMatrixWorld(true)
    const forearm = model.getObjectByName('Unterarm_left')!
    const cuff = forearm.children.find(child => child instanceof Mesh)!
    const direction = new Vector3(0, 0, -1).transformDirection(forearm.matrixWorld)
    for (const y of [-.062, -.079, -.100]) {
      ray.set(forearm.localToWorld(new Vector3(0, y, 1)), direction)
      const shell = ray.intersectObject(cuff)[0]
      const cloth = ray.intersectObject(sleeve)[0]
      expect(shell.distance).toBeLessThan(cloth.distance)
    }
    disposeCharacter(model)
  }
})
