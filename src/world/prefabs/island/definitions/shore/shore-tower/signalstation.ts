import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { coastalLookout } from '../../../parts/coastal-lookout'

export default definePrefab({
  lore: { stories: [
    'Die Signalfrau hisste versehentlich zwei widersprüchliche Flaggen. Der Lotse kam persönlich nachsehen und fand sie fiebernd am Mast. Von da an galt das Flaggenpaar als Hilferuf.',
  ] },
  id: 'shore-tower-8', name: 'Signalstation', family: 'shore-tower', residents: ['warden'], site: 'shore',
  profile: { width: 4, length: 4, height: 16, groundProbeReach: 7,
    maxGroundRelief: 6, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 7,
}, p => {
  const w = 4, floors = p.appearance('Geschosse', [2, 3])
  const h = floors * 4
  const active = p.appearance('Signal bei Entdeckung', ['An', 'Aus']) === 'An'
  const weathered = p.appearance('Erhaltung', ['Fester Stein', 'Salzkruste']) === 'Salzkruste'
  p.describe('Schaftbreite', w)
  p.describe('Signalhöhe', h + 2)
  p.place(coastalLookout, [0, 0, 0], {
    w, l: 4, floors, storey: 4, crown: 'Gedeckt', overhang: 0, weathered,
    beacon: active ? Block.LitCoastLens : Block.CoastLens,
    loot: [{ id: Block.WindCloth, count: 2 }, { id: Item.Glass, count: 3 }],
  })
  const flags = p.appearance('Flaggenpaar', ['Rot über Weiß', 'Weiß über Rot']) === 'Rot über Weiß'
  p.box(0, h + 4, 0, 0, h + 11, 0, p.palette.beam)
  for (const side of [-1, 1]) {
    const y = h + (side < 0 ? 10 : 7)
    p.box(side, y, 0, 3 * side, y + 1, 0, (side < 0) === flags ? Block.CoralCeramic : Block.CanvasLinen)
    p.cell(4 * side, y, 0, Block.WindCloth)
  }
  p.cell(-3, 1, 1, Block.MarconiSet)
  p.cell(-3, 1, -1, Block.Bookcase)
})
