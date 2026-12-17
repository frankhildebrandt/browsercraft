import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { shoreTerrace, timberBay } from '../../../parts/shore-terrace'
import { domeRoof } from '../../../parts/toolkit'

export default definePrefab({
  lore: { stories: [
    'Der Pavillon war für Musik bestimmt. Beim ersten Konzert regnete es so laut aufs Dach, dass die Trommler ihre Stöcke hinlegten und den Regen ihr Stück beenden ließen.',
  ] },
  id: 'shore-pavilion-8', name: 'Uferpavillon', family: 'shore-pavilion', site: 'shore',
  profile: { width: 4, length: 4, height: 9, groundProbeReach: 6,
    maxGroundRelief: 6, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 7,
}, p => {
  shoreTerrace(p, 4, 4)
  const height = p.appearance('Bühnenhöhe', [3, 4])
  p.place(timberBay, [0, 0, 0], { w: 3, l: 3, height })
  p.place(domeRoof, [0, height + 1, 0], { radius: 4, rise: 3, surface: Block.OxidizedCopper, rib: Block.BrassPanel })
  for (const x of [-3, 3]) {
    p.box(x, 1, -2, x, 1, 2, Block.UpholsteredBench)
    p.cell(x, height - 1, 0, Block.MourningBell)
    p.cell(x, 1, 4, Block.CopperLantern)
  }
  p.treasure(-2, 1, -2, [{ id: Block.CopperLantern, count: 2 }, { id: Block.BrassPanel, count: 2 }])
})
