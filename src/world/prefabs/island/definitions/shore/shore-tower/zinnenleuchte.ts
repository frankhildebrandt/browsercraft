import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { coastalLookout } from '../../../parts/coastal-lookout'

export default definePrefab({
  lore: { stories: [
    'Zwischen den Zinnen stand das Licht auch bei schwerstem Wind ruhig. Der Baumeister hatte die Lücken nach der Breite seiner ausgebreiteten Mantelärmel bemessen.',
  ] },
  id: 'shore-tower-6', name: 'Zinnenleuchte', family: 'shore-tower', residents: ['warden'], site: 'shore',
  profile: { width: 4, length: 4, height: 16, groundProbeReach: 7,
    maxGroundRelief: 6, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 5,
}, p => {
  const w = 4, floors = p.appearance('Geschosse', [2, 3])
  const h = floors * 4
  const active = p.appearance('Signal bei Entdeckung', ['An', 'Aus']) === 'An'
  const weathered = p.appearance('Erhaltung', ['Fester Stein', 'Salzkruste']) === 'Salzkruste'
  p.describe('Schaftbreite', w)
  p.describe('Signalhöhe', h + 2)
  p.place(coastalLookout, [0, 0, 0], {
    w, l: 4, floors, storey: 4, crown: 'Offen', overhang: 1, weathered,
    beacon: active ? Block.LitCoastLens : Block.CoastLens,
    loot: [{ id: Block.LimestoneAshlar, count: 2 }, { id: Item.Glass, count: 3 }],
  })
  const cap = p.appearance('Zinnen', ['Gekalkt', 'Dunkel']) === 'Gekalkt' ? Block.LimestoneAshlar : Block.SlateAshlar
  for (const x of [-5, 5]) {
    for (let z = -4; z <= 5; z += 2) p.box(x, h + 1, z, x, h + 2, z, cap)
  }
  for (const z of [-4, 5]) for (let x = -3; x <= 3; x += 2) p.box(x, h + 1, z, x, h + 2, z, cap)
  p.box(-3, h + 1, -1, -3, h + 2, 1, Block.CopperGrille)
})
