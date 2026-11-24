import { Color, Mesh, MeshStandardMaterial } from 'three'
import { expect, test } from 'vitest'
import { decodeAppearance, defaultAppearance, encodeAppearance } from '../src/characters/appearance'
import { bodyGearPiece, bodyGearVariants } from '../src/characters/body-gear-catalog'
import { dyes } from '../src/characters/catalog'
import { gearPairs, wardrobe } from '../src/characters/wardrobe'
import { characterModel, disposeCharacter } from '../src/render/characters/character-model'
import { gearPart } from '../src/render/characters/gear-mesh'
import { PixelMesh } from '../src/render/characters/pixel-mesh'
import { HandModel } from '../src/render/hand-model'

const gear = { piece: 0, pattern: 3, primary: 12, secondary: 22, trim: 9 }

test('WW2 codes retain the independent shoulders and copy every shared limb onto both sides', () => {
  const header = 'ww2-000102020004000001010101020202030b'
  const parts = ['0000000000', '0703161109', '0d05161504', '0400181608', '01010f0301',
    '0304060708', '0000000000', '04021a1b1c', '06051c1d1e', '0000000000']
  const appearance = decodeAppearance(header + parts.join(''))!
  expect(appearance.gear.leftShoulder).toEqual({ piece: 7, pattern: 3, primary: 22, secondary: 17, trim: 9 })
  expect(appearance.gear.rightShoulder).toEqual({ piece: 13, pattern: 5, primary: 22, secondary: 21, trim: 4 })
  expect(appearance.gear.leftHand).toEqual({ piece: 3, pattern: 4, primary: 6, secondary: 7, trim: 8 })
  for (const category of ['wrists', 'hands', 'legs', 'feet'] as const) {
    const [left, right] = gearPairs[category]
    expect(appearance.gear[left].piece).toBeGreaterThan(0)
    expect(appearance.gear[right]).toEqual(appearance.gear[left])
    expect(appearance.gear[right]).not.toBe(appearance.gear[left])
  }
  expect(decodeAppearance(encodeAppearance(appearance))).toEqual(appearance)
  parts[9] = '0700000000'
  expect(decodeAppearance(header + parts.join(''))).toBeUndefined()
})

test('the remaining armor categories each gain six distinct 3D shapes', () => {
  for (const slot of ['chest', 'leftWrist', 'leftHand', 'waist', 'leftLeg', 'leftFoot', 'back'] as const) {
    const { category } = wardrobe[slot]
    const outlines = new Set<string>()
    for (const [index, item] of bodyGearVariants[category].entries()) {
      const builder = new PixelMesh()
      gearPart(builder, slot, { ...gear, piece: index + 7 }, [0, 0, 0], [1, 1, 1], 'human', slot === 'back' ? -1 : 1)
      const { geometry } = builder.mesh()
      geometry.computeBoundingBox()
      const box = geometry.boundingBox!
      const positions = geometry.getAttribute('position')
      expect(positions.count, item.name).toBeGreaterThan(30)
      expect(box.max.z - box.min.z, item.name).toBeGreaterThan(.075)
      outlines.add(Array.from(positions.array).join(','))
      geometry.dispose()
    }
    expect(outlines.size, slot).toBe(6)
  }
})

test('left and right hands and boots retain their own pieces, dyes and patterns on the rig and in character codes', () => {
  const appearance = defaultAppearance()
  const original = characterModel(appearance)
  Object.assign(appearance.gear, {
    leftHand: { ...gear, piece: bodyGearPiece('hands', 'clawGlove') },
    rightHand: { ...gear, piece: bodyGearPiece('hands', 'sealGlove'), primary: 23, pattern: 7 },
    leftFoot: { ...gear, piece: bodyGearPiece('feet', 'scaleBoot') },
    rightFoot: { ...gear, piece: bodyGearPiece('feet', 'blockBoot'), primary: 18, pattern: 2 },
  })
  const decoded = decodeAppearance(encodeAppearance(appearance))!
  expect(decoded).toEqual(appearance)
  const customized = characterModel(decoded)
  const positions = (root: typeof original, name: string) => {
    const part = root.getObjectByName(name)!.children.find(child => child instanceof Mesh)!
    return Array.from(part.geometry.getAttribute('position').array).join(',')
  }
  for (const joint of ['Unterarm_right', 'Unterarm_left', 'Stiefel_right', 'Stiefel_left']) {
    expect(positions(customized, joint)).not.toBe(positions(original, joint))
  }
  expect(positions(customized, 'Unterarm_right')).not.toBe(positions(customized, 'Unterarm_left'))
  expect(positions(customized, 'Stiefel_right')).not.toBe(positions(customized, 'Stiefel_left'))
  disposeCharacter(original)
  disposeCharacter(customized)

  const hand = new HandModel()
  hand.style(encodeAppearance(decoded), false)
  expect(hand.object.children).toHaveLength(6)
  const glove = hand.object.children[2] as Mesh<never, MeshStandardMaterial>
  expect(glove.material.color.equals(new Color(dyes[decoded.gear.rightHand.primary][1]))).toBe(true)
})
