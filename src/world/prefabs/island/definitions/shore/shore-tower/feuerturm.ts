import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { coastalLookout } from '../../../parts/coastal-lookout'

export default definePrefab({
  lore: { stories: [
    'Der Feuerwart führte über jeden verbrannten Scheit Buch. Nur ein Eintrag lautet Wiegenholz. In der Sturmnacht hatte ihm seine Tochter die längst zu kleine Wiege gebracht.',
    'Der Wächter hängte früher sein rotes Hemd hinaus, sobald das Postboot in Sicht kam. Dann lief das halbe Dorf ans Ufer.',
  ] },
  id: 'shore-tower-7', name: 'Feuerturm', family: 'shore-tower', residents: ['warden'], site: 'shore',
  profile: { width: 4, length: 4, height: 15, groundProbeReach: 6, maxGroundRelief: 5,
    faceWater: 'coast', waterBody: 'ocean', requiresAccess: true }, trimOffset: 6,
}, p => {
  const shape = p.appearance('Turmform', ['Schlanker Schaft', 'Breite Galerie', 'Offener Feuerturm'])
  const floors = p.appearance('Geschosse', [2, 3])
  const weathered = p.appearance('Erhaltung', ['Gepflegt', 'Salzgezeichnet']) === 'Salzgezeichnet'
  const active = p.appearance('Signal bei Entdeckung', ['An', 'Aus']) === 'An'
  const w = shape === 'Breite Galerie' ? 4 : 3
  p.describe('Schaftbreite', w)
  p.describe('Signalhöhe', floors * 4 + 2)
  p.place(coastalLookout, [0, 0, 0], {
    w, l: 4, floors, storey: 4, crown: shape === 'Offener Feuerturm' ? 'Offen' : 'Gläsern',
    overhang: shape === 'Breite Galerie' ? 1 : 0, weathered, beacon: active ? Block.LitCoastLens : Block.CoastLens,
    loot: [{ id: Item.CopperIngot, count: 2 + Math.floor(p.roll(55) * 3) }, { id: Item.Glass, count: 4 }],
  })
})
