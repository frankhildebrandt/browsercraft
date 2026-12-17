import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { beachFind } from '../../../parts/beach-find'

export default definePrefab({
  lore: { stories: [
    'Das Strandgras hielt einen glatten Riemen fest. Ein Junge nahm ihn zum Rudern und gab ihn zurück, als sein alter Besitzer ihm die eingeritzten Längenmaße zeigen konnte.',
  ] },
  id: 'drift-6', name: 'Holz im Strandgras', family: 'drift', site: 'shore',
  profile: { width: 4, length: 3, height: 4, groundProbeReach: 5,
    maxGroundRelief: 5, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 5,
}, p => {
  const { side, timber } = beachFind(p)
  const grass = p.appearance('Saum', ['Schilf', 'Dünengras']) === 'Schilf' ? Block.Reeds : Block.DryGrass
  for (const x of [-3, -2, 2, 3]) for (let z = -2; z <= 2; z++) {
    if (p.roll(13, x, z) < .24) continue
    p.post(x, 0, z, Block.DuneSand)
    p.cell(x, 1, z, grass)
  }
  p.post(-side * 3, 0, 1, Block.DuneSand)
  p.box(-side * 3, 1, 1, side, 1, 1, timber)
  p.box(side, 1, 0, side * 2, 1, 1, Block.Driftwood)
  p.cell(-side, 2, 1, Block.RopeCoil)
  p.treasure(side, 1, -1, [{ id: Block.DryGrass, count: 2 }, { id: Block.Driftwood, count: 3 }])
})
