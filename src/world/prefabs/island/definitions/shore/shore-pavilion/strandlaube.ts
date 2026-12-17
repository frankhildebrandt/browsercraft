import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { shoreTerrace, timberBay } from '../../../parts/shore-terrace'
import { houseRoof } from '../../../parts/toolkit'

export default definePrefab({
  lore: { stories: [
    'In der Laube saß eine Stickerin mit zu wenig Licht zum Arbeiten. Die Fischer strichen ihr einen Tisch weiß. Seitdem konnte sie am Strand bis tief ins Abendrot nähen.',
  ] },
  id: 'shore-pavilion-1', name: 'Strandlaube', family: 'shore-pavilion', site: 'shore',
  profile: { width: 3, length: 3, height: 9, groundProbeReach: 5,
    maxGroundRelief: 6, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 0,
}, p => {
  shoreTerrace(p, 3, 3)
  const h = p.appearance('Laubenhöhe', [3, 4])
  p.place(timberBay, [0, 0, 0], { w: 2, l: 2, height: h })
  p.place(houseRoof, [0, h + 1, 0], { halfWidth: 2, halfLength: 2, form: 'gable', covering: 'thatch' })
  p.box(-2, 1, -1, -2, h - 1, 1, Block.MossTrellis)
  p.cell(1, 1, 1, Block.DiningTable)
  p.cell(1, 2, 1, Block.CanvasLinen)
  p.cell(2, 1, 1, Block.WickerStool)
  p.cell(1, h - 1, 2, Block.HangingLantern)
  p.treasure(-1, 1, -1, [{ id: Block.CanvasLinen, count: 3 }, { id: Block.PaperLantern, count: 1 }])
})
