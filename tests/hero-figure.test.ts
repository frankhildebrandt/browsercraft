import { expect, test } from 'vitest'
import { changeFolk, defaultAppearance } from '../src/characters/appearance'
import { baseClothingColors } from '../src/characters/base-clothing'
import { hairColors, skinColors } from '../src/characters/catalog'
import { statSync } from 'node:fs'
import { heroPaintRatios } from '../src/render/characters/hero-material'
import { sculptedHeadColors } from '../src/render/characters/sculpted-head'
import { heroColors, heroFigureName, heroHairParts, isHeroAppearance } from '../src/render/characters/hero-figure'

test('Wegmenschen and aurochs folk use the painted hero figures', () => {
  const appearance = defaultAppearance()
  changeFolk(appearance, 0)
  expect(isHeroAppearance(appearance)).toBe(true)
  changeFolk(appearance, 4)
  expect(isHeroAppearance(appearance)).toBe(false)
  changeFolk(appearance, 5)
  appearance.features.presentation = 0
  expect(isHeroAppearance(appearance)).toBe(true)
  appearance.features.presentation = 1
  expect(isHeroAppearance(appearance)).toBe(true)
})

test('each hero appearance loads the figure of its folk and presentation', () => {
  const appearance = defaultAppearance()
  changeFolk(appearance, 0)
  appearance.features.presentation = 0
  expect(heroFigureName(appearance)).toBe('wegmensch-0')
  appearance.features.presentation = 1
  expect(heroFigureName(appearance)).toBe('wegmensch-1')
  changeFolk(appearance, 5)
  appearance.features.presentation = 0
  expect(heroFigureName(appearance)).toBe('auerochse-0')
  appearance.features.presentation = 1
  expect(heroFigureName(appearance)).toBe('auerochse-1')
})

test('equipment dyes leave the visible base shirt and trousers in their editor colours', () => {
  const appearance = defaultAppearance()
  changeFolk(appearance, 0)
  Object.assign(appearance.features, { skin: 5, hairColor: 3 })
  appearance.gear.chest = { piece: 1, pattern: 0, primary: 12, secondary: 0, trim: 0 }
  appearance.baseClothing = { shirt: 4, trousers: 6 }
  appearance.gear.leftLeg = { piece: 3, pattern: 0, primary: 0, secondary: 0, trim: 0 }
  const [skin, hair, tunic, trousers] = heroColors(appearance)
  expect([skin, hair, tunic]).toEqual([skinColors[5][1], hairColors[3][1], baseClothingColors(appearance).shirt])
  expect(trousers).toBe(baseClothingColors(appearance).trousers)
})

test('both Wegmensch presentations wear the chosen hairstyle and modelled beard', () => {
  const appearance = defaultAppearance()
  changeFolk(appearance, 0)
  Object.assign(appearance.features, { presentation: 0, hair: 3, beard: 4 })
  expect(heroHairParts(appearance)).toEqual(['Haar_3', 'Bart_4'])
  Object.assign(appearance.features, { hair: 0, beard: 1 })
  expect(heroHairParts(appearance)).toEqual([])
  Object.assign(appearance.features, { presentation: 1, hair: 5, beard: 4 })
  expect(heroHairParts(appearance)).toEqual(['Haar_5', 'Bart_4'])
})

test('aurochs paint uses relative editor colors and keeps the default painting', () => {
  const appearance = defaultAppearance()
  changeFolk(appearance, 5)
  expect(heroPaintRatios(appearance).map(color => color.toArray())).toEqual(Array(4).fill([1, 1, 1]))
  Object.assign(appearance.features, { skin: 17, hairColor: 8 })
  appearance.baseClothing.trousers = 2
  const [fur, mane, shirt, skirt] = heroPaintRatios(appearance)
  expect(fur.b).toBeGreaterThan(fur.r)
  expect(mane.r).toBeGreaterThan(1)
  expect(shirt.r).toBe(1)
  expect(skirt.toArray()).not.toEqual([1, 1, 1])
})

test('sculpted brows and beard follow separate editor swatches', () => {
  const appearance = defaultAppearance()
  Object.assign(appearance.features, { hairColor: 0, beardColor: 8 })
  const [, brows, , beard] = sculptedHeadColors(appearance)
  expect([brows, beard]).toEqual([hairColors[0][1], hairColors[8][1]])
})

test.each(['auerochse-0', 'auerochse-1', 'funkling-1'])('%s fits in a two-megabyte download', figure => {
  const files = ['.glb', '-normal.webp', '-bereiche.png', '-schatten.webp']
  const bytes = files.map(suffix => statSync(new URL('../public/characters/' + figure + suffix, import.meta.url)).size)
  expect(bytes.reduce((sum, size) => sum + size, 0)).toBeLessThanOrEqual(2_000_000)
})

test('only the female Funkling selects the copperworker assets', () => {
  const appearance = defaultAppearance()
  changeFolk(appearance, 2)
  appearance.features.presentation = 0
  expect(heroFigureName(appearance)).toBeUndefined()
  appearance.features.presentation = 1
  expect(heroFigureName(appearance)).toBe('funkling-1')
})

test('the copperworker binds the bare scalp, selected forelock and modelled chin fluff', () => {
  const appearance = defaultAppearance()
  changeFolk(appearance, 2)
  Object.assign(appearance.features, { presentation: 1, hair: 0, beard: 1 })
  expect(heroHairParts(appearance)).toEqual(['Haar_0'])
  Object.assign(appearance.features, { hair: 8, beard: 5 })
  expect(heroHairParts(appearance)).toEqual(['Haar_8', 'Bart_5'])
})
