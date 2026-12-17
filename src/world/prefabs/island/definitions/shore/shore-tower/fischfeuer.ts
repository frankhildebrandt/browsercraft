import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { coastalLookout } from '../../../parts/coastal-lookout'

export default definePrefab({
  lore: { stories: [
    'Das Fischfeuer roch einst nach dem Öl des ganzen Fangs. Als die Männer ohne Fische heimkehrten, spendete die Köchin ihr letztes Fett. Ein Boot fehlte noch.',
  ] },
  id: 'shore-tower-4', name: 'Fischfeuer', family: 'shore-tower', residents: ['warden'], site: 'shore',
  profile: { width: 3, length: 4, height: 16, groundProbeReach: 7,
    maxGroundRelief: 6, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 3,
}, p => {
  const w = 3, floors = p.appearance('Geschosse', [1, 2])
  const h = floors * 4
  const active = p.appearance('Signal bei Entdeckung', ['An', 'Aus']) === 'An'
  const weathered = p.appearance('Erhaltung', ['Fester Stein', 'Salzkruste']) === 'Salzkruste'
  p.describe('Schaftbreite', w)
  p.describe('Signalhöhe', h + 2)
  p.place(coastalLookout, [0, 0, 0], {
    w, l: 4, floors, storey: 4, crown: 'Offen', overhang: 1, weathered,
    beacon: active ? Block.LitCoastLens : Block.CoastLens,
    loot: [{ id: Block.Campfire, count: 2 }, { id: Item.Glass, count: 3 }],
  })
  const hearth = p.appearance('Kochplatz', ['Ziegel', 'Schiefer']) === 'Ziegel' ? Block.FlemishBrick : Block.SlateAshlar
  p.box(2, 1, 3, 2, h + 2, 3, hearth)
  p.cell(2, 1, 3, Block.Furnace)
  p.cell(2, h + 3, 3, Block.Campfire)
  p.cell(-2, 1, -1, Block.DiningTable)
  p.cell(-2, 2, -1, Block.CeramicJug)
  p.box(-w, 1, 5, w, 1, 5, Block.SplitFirewood)
  for (let x = -w; x <= w; x++) p.post(x, 0, 5, hearth)
})
