import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { shoreTerrace, timberBay } from '../../../parts/shore-terrace'
import { houseRoof } from '../../../parts/toolkit'

export default definePrefab({
  lore: { stories: [
    'Die Mönche teilten bei Sturm ihre Suppe mit Schiffbrüchigen. Einer kam im Sommer als Koch zurück. Seitdem schmeckte sie endlich auch bei ruhigem Wetter.',
  ] },
  id: 'shore-pavilion-5', name: 'Küstenkloster', family: 'shore-pavilion', site: 'shore',
  profile: { width: 6, length: 5, height: 9, groundProbeReach: 8,
    maxGroundRelief: 6, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 4,
}, p => {
  shoreTerrace(p, 6, 5)
  const h = p.appearance('Glockengiebel', [7, 9])
  p.place(timberBay, [0, 0, 0], { w: 4, l: 3, height: 4 })
  for (const side of [-1, 1]) {
    p.box(side * 4, 1, -2, side * 4, 3, 2, Block.LimestoneAshlar)
    p.box(side * 4, 2, -1, side * 4, 2, 1, Block.AmberAbbeyWindow + (p.rotation + 1) % 2)
    p.box(side * 4, 1, 3, side, 3, 3, Block.LimestoneAshlar)
    p.box(side * 4, 1, -3, side, 3, -3, Block.LimestoneAshlar)
  }
  p.place(houseRoof, [0, 5, 0], { halfWidth: 4, halfLength: 3, form: 'gable', covering: 'tile' })
  for (const z of [-1, 1]) p.post(6, h, z, Block.LimestoneAshlar)
  p.box(6, h, -1, 6, h, 1, p.palette.beam)
  p.cell(6, h - 1, 0, Block.MourningBell)
  p.box(-2, 1, -1, -2, 1, 1, Block.DiningTable)
  for (const z of [-1, 1]) p.cell(-3, 1, z, Block.WoodenSeat)
  p.cell(-2, 2, 0, Block.CeramicJug)
  p.cell(3, 1, 2, Block.Furnace)
  p.box(3, 2, 2, 3, 8, 2, Block.FlemishBrick)
  p.treasure(2, 1, 2, [{ id: Block.WindgrainLoaf, count: 3 }, { id: Block.CeramicJug, count: 1 }])
})
