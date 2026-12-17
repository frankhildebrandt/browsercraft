import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { coastalLookout } from '../../../parts/coastal-lookout'
import { dryingRack } from '../../../parts/working-pier'

export default definePrefab({
  lore: { stories: [
    'Die Strandwacht zog zuerst nur leere Netze aus der Brandung. Ein Junge prüfte trotzdem jeden Knoten. Eines Tages fand er daran die Leine eines gekenterten Beiboots.',
  ] },
  id: 'shore-tower-3', name: 'Strandwacht', family: 'shore-tower', residents: ['warden'], site: 'shore',
  profile: { width: 4, length: 4, height: 16, groundProbeReach: 7,
    maxGroundRelief: 6, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 2,
}, p => {
  const w = 4, floors = p.appearance('Geschosse', [1, 2])
  const h = floors * 4
  const active = p.appearance('Signal bei Entdeckung', ['An', 'Aus']) === 'An'
  const weathered = p.appearance('Erhaltung', ['Fester Stein', 'Salzkruste']) === 'Salzkruste'
  p.describe('Schaftbreite', w)
  p.describe('Signalhöhe', h + 2)
  p.place(coastalLookout, [0, 0, 0], {
    w, l: 4, floors, storey: 4, crown: 'Gedeckt', overhang: 1, weathered,
    beacon: active ? Block.LitCoastLens : Block.CoastLens,
    loot: [{ id: Block.RopeCoil, count: 2 }, { id: Item.Glass, count: 3 }],
  })
  const side = p.appearance('Rettungsbucht', ['Links', 'Rechts']) === 'Links' ? -1 : 1
  for (let x = w + 1; x <= w + 3; x++) for (let z = -2; z <= 4; z++) p.post(x * side, 0, z, p.palette.wood)
  p.box(w * side, 1, 2, w * side, 2, 2, Block.Air)
  p.cell((w + 2) * side, 1, 4, Block.RescueReel)
  p.cell((w + 1) * side, 1, 4, Block.RopeCoil)
  p.place(dryingRack, [(w + 3) * side, 1, 0], { span: 2, weathered }, 1)
  p.cell(-w, h + 1, 3, Block.ShipBell)
})
