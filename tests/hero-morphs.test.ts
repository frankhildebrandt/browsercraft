import { expect, test } from 'vitest'
import { defaultAppearance } from '../src/characters/appearance'
import { features } from '../src/characters/catalog'
import { BufferGeometry, Float32BufferAttribute, Mesh } from 'three'
import { followBlink } from '../src/render/characters/eye-blink'
import { heroMorphWeights, prepareHeroMorphs, applyHeroMorphs } from '../src/render/characters/hero-morphs'

test('each editor choice has a distinct shape on its own facial controls', () => {
  const f = defaultAppearance().features
  for (const key of ['head', 'eyes', 'brows', 'mouth', 'nose', 'traits', 'hair', 'beard'] as const) {
    const choices = features[key].map((_, index) => JSON.stringify(heroMorphWeights({ ...f, [key]: index }, true)))
    expect(new Set(choices).size, key).toBe(features[key].length)
  }
})

test('human hair and beard meshes need no mane or horn deformation', () => {
  const f = defaultAppearance().features
  expect(heroMorphWeights(f, false)).toEqual(heroMorphWeights({ ...f, hair: 7, beard: 5 }, false))
})

test('a blink animates both eye vertices without resetting the selected facial shapes', () => {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute([-.036, .17, .10, .036, .17, .10], 3))
  prepareHeroMorphs(geometry, 'human')
  const head = new Mesh(geometry)
  head.name = 'Modellierter Kopf'
  const other = new Mesh(geometry)
  applyHeroMorphs(head, { ...defaultAppearance().features, head: 3 }, false)
  const before = [...head.morphTargetInfluences!]
  const blink = followBlink(head)!
  blink.advance(2.32)
  expect(head.morphTargetInfluences![head.morphTargetDictionary!.blink]).toBe(1)
  const delta = geometry.morphAttributes.position![head.morphTargetDictionary!.blink]
  expect(delta.getY(0)).toBeLessThan(0)
  expect(delta.getY(1)).toBe(delta.getY(0))
  expect(other.morphTargetInfluences!.every(weight => weight === 0)).toBe(true)
  blink.reset()
  expect(head.morphTargetInfluences).toEqual(before)
})

test('Funkling relief moves the ear tips independently of the clothes and eyes', () => {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute([.25, 1.56, 0, .25, 1.05, 0, .07, 1.58, .15], 3))
  prepareHeroMorphs(geometry, 'gnome')
  const targets = geometry.morphAttributes.position!
  const relief = targets.find(attribute => attribute.name === 'relief')!
  expect(relief.getX(0)).toBeGreaterThan(.03)
  expect(relief.getX(1)).toBe(0)
  expect(relief.getX(2)).toBe(0)
  expect(targets.some(attribute => attribute.name === 'blink')).toBe(true)
})
