import { expect, test } from 'vitest'
import { changeFolk, defaultAppearance } from '../src/characters/appearance'
import { baseClothingColors } from '../src/characters/base-clothing'
import { dyes, hairColors, skinColors } from '../src/characters/catalog'
import { heroColors, isHeroAppearance } from '../src/render/characters/hero-figure'

test('only Wegmenschen use the painted hero figures', () => {
  const appearance = defaultAppearance()
  changeFolk(appearance, 0)
  expect(isHeroAppearance(appearance)).toBe(true)
  changeFolk(appearance, 4)
  expect(isHeroAppearance(appearance)).toBe(false)
})

test('the hero figure takes skin, hair, tunic and trouser colors from the editor', () => {
  const appearance = defaultAppearance()
  changeFolk(appearance, 0)
  Object.assign(appearance.features, { skin: 5, hairColor: 3 })
  appearance.gear.chest = { piece: 1, pattern: 0, primary: 12, secondary: 0, trim: 0 }
  appearance.gear.leftLeg = { piece: 0, pattern: 0, primary: 0, secondary: 0, trim: 0 }
  const [skin, hair, tunic, trousers] = heroColors(appearance)
  expect([skin, hair, tunic]).toEqual([skinColors[5][1], hairColors[3][1], dyes[12][1]])
  expect(trousers).toBe(baseClothingColors(appearance).trousers)
})
