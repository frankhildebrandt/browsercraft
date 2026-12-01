import { expect, test } from 'vitest'
import { gearSlots, wardrobe } from '../src/characters/wardrobe'
import { gearSignatures } from './hero-gear-signature'
import { unequippedHero, usePaintedHeroAssets } from './painted-hero-fixture'

usePaintedHeroAssets()

test.each([[0, 0], [5, 0], [0, 1], [5, 1], [2, 1]])('each catalogue cut fits figure %i/%i and remains distinct at identical dyes', async (folk, presentation) => {
  const appearance = unequippedHero(folk, presentation)
  const cuts = new Map(gearSlots.map(slot => [slot, new Map<string, number>()]))
  const longest = Math.max(...gearSlots.map(slot => wardrobe[slot].pieces.length))
  for (let i = 0; i < longest; i++) {
    for (const slot of gearSlots) appearance.gear[slot] = { piece: 1 + i % wardrobe[slot].pieces.length, pattern: 3, primary: 4, secondary: 6, trim: 8 }
    const surfaces = await gearSignatures(appearance)
    for (const slot of gearSlots) {
      const piece = appearance.gear[slot].piece
      const signature = surfaces.get(slot)
      expect(signature, slot).toBeDefined()
      const previous = cuts.get(slot)!.get(signature!)
      if (previous !== undefined) expect(previous, `${slot}: ${wardrobe[slot].pieces[piece - 1]}`).toBe(piece)
      cuts.get(slot)!.set(signature!, piece)
    }
  }
}, 30_000)
