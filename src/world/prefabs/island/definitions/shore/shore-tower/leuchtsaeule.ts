import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { coastalLookout } from '../../../parts/coastal-lookout'

export default definePrefab({
  lore: { stories: [
    'Auf der Leuchtsäule löste eine Möwe die lose Blende. Das Licht wanderte über den Strand und fiel auf einen Gestrandeten. Die Helfer nahmen zuerst die Leiter und später die Möwe in ihr Wappen auf.',
  ] },
  id: 'shore-tower-2', name: 'Leuchtsäule', family: 'shore-tower', residents: ['warden'], site: 'shore',
  profile: { width: 3, length: 4, height: 16, groundProbeReach: 7,
    maxGroundRelief: 6, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 1,
}, p => {
  const w = 3, floors = p.appearance('Geschosse', [3, 4])
  const h = floors * 4
  const active = p.appearance('Signal bei Entdeckung', ['An', 'Aus']) === 'An'
  const weathered = p.appearance('Erhaltung', ['Fester Stein', 'Salzkruste']) === 'Salzkruste'
  p.describe('Schaftbreite', w)
  p.describe('Signalhöhe', h + 2)
  p.place(coastalLookout, [0, 0, 0], {
    w, l: 4, floors, storey: 4, crown: 'Gläsern', overhang: 0, weathered,
    beacon: active ? Block.LitCoastLens : Block.CoastLens,
    loot: [{ id: Block.SurveyStone, count: 2 }, { id: Item.Glass, count: 3 }],
  })
  const stripe = p.appearance('Tageszeichen', ['Kupfer', 'Blau']) === 'Blau' ? Block.BlueCeramic : Block.CopperPanel
  for (const x of [-w, w]) for (const z of [-4, 4]) p.box(x, 2, z, x, h - 1, z, stripe)
  for (const side of [-1, 1]) {
    for (const z of [-3, 3]) {
      p.post(side * (w + 1), 5, z, Block.TideLimestone)
      p.post(side * (w + 2), 2, z, Block.TideLimestone)
      p.cell(side * (w + 2), 3, z, stripe)
      p.cell(side * (w + 1), 6, z, stripe)
    }
    for (let y = 4; y < h; y += 4) {
      p.box(side * (w + 1), y, -3, side * (w + 1), y, 3, stripe)
      p.box(-w, y, side * 5, w, y, side * 5, stripe)
    }
  }
  p.box(0, h + 6, 0, 0, h + 8, 0, Block.BrassPanel)
  p.cell(0, h + 9, 0, Block.SignalBall)
})
