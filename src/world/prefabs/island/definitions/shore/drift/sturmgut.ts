import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { beachFind } from '../../../parts/beach-find'

export default definePrefab({
  lore: { stories: [
    'Aus dem Sturmgut suchte der Wirt nur den hässlichsten Balken aus. Er hatte einmal zu seinem Kinderzimmer gehört und wurde nun die Schwelle seiner neuen Haustür.',
  ] },
  id: 'drift-4', name: 'Sturmgut', family: 'drift', site: 'shore',
  profile: { width: 4, length: 3, height: 4, groundProbeReach: 5,
    maxGroundRelief: 5, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 3,
}, p => {
  const { side, timber } = beachFind(p)
  const h = p.appearance('Mastbruch', [2, 3, 4])
  p.post(-side * 2, h, 0, timber)
  p.box(-side * 2, h, 0, -side * 4, h, 0, p.palette.wood)
  p.box(-side * 4, 1, 0, -side * 4, h - 1, 0, Block.CanvasOchre)
  for (let i = 1; i <= 4; i++) {
    p.post(side * i, 0, 1, Block.FjordShingle)
    p.cell(side * i, 1, 1, i < 3 ? Block.FreightCrate : Block.Driftwood)
  }
  p.cell(2 * side, 2, 1, Block.CeramicJug)
  p.treasure(side, 1, -1, [{ id: Block.CanvasOchre, count: 2 }, { id: Block.CeramicJug, count: 1 }])
})
