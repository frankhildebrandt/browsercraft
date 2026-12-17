import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { shoreTerrace } from '../../../parts/shore-terrace'

export default definePrefab({
  lore: { stories: [
    'Im Windschutz sammelten sich nach dem Sturm die verlorenen Mützen. Die Fischer steckten sie auf Stangen. Von weitem sah es aus, als winke den Booten das ganze Dorf.',
  ] },
  id: 'shore-pavilion-3', name: 'Windschutz am Strand', family: 'shore-pavilion', site: 'shore',
  profile: { width: 3, length: 3, height: 9, groundProbeReach: 5,
    maxGroundRelief: 6, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 2,
}, p => {
  shoreTerrace(p, 3, 3)
  const h = p.appearance('Windschirm', [2, 3, 4])
  for (const x of [-3, 3]) {
    p.box(x, 1, -2, x, h, 0, Block.BambooSlats)
    p.box(x, 1, 1, x, h + 1, 1, p.palette.beam)
    p.cell(x, h + 2, 1, Block.WindCloth)
    p.cell(x, h + 2, 2, Block.WindCloth)
  }
  p.box(-3, 1, -2, -1, h, -2, Block.BambooSlats)
  p.box(1, 1, -2, 3, h, -2, Block.BambooSlats)
  p.cell(-2, 1, -1, Block.WickerStool)
  p.cell(-1, 1, -1, Block.WickerStool)
  p.treasure(2, 1, -1, [{ id: Block.WindCloth, count: 2 }, { id: Block.BambooSlats, count: h }])
})
