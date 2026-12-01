import { expect, test } from 'vitest'
import { gearSlots, wardrobe } from '../src/characters/wardrobe'
import { gearSignatures } from './hero-gear-signature'
import { unequippedHero, usePaintedHeroAssets } from './painted-hero-fixture'

usePaintedHeroAssets()

test('every fitted catalogue piece responds to each dye channel and the selected pattern', async () => {
  const appearance = unequippedHero(5)
  const longest = Math.max(...gearSlots.map(slot => wardrobe[slot].pieces.length))
  for (let i = 0; i < longest; i++) {
    for (const slot of gearSlots) appearance.gear[slot] = { piece: 1 + i % wardrobe[slot].pieces.length, pattern: 3, primary: 4, secondary: 6, trim: 8 }
    const original = await gearSignatures(appearance)
    for (const field of ['primary', 'secondary', 'trim', 'pattern'] as const) {
      const changed = structuredClone(appearance)
      for (const slot of gearSlots) changed.gear[slot][field] = 0
      const dyed = await gearSignatures(changed)
      const unchanged = gearSlots.filter(slot => original.get(slot) === dyed.get(slot))
      expect.soft(unchanged.map(slot => `${slot}: ${wardrobe[slot].pieces[appearance.gear[slot].piece - 1]}`), field).toEqual([])
    }
  }
}, 30_000)
