import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { beachFind } from '../../../parts/beach-find'

export default definePrefab({
  lore: { stories: [
    'Auf den Spanten erkannte eine Zimmerin ihre eigenen Beilspuren. Sie wusste, von welchem Schiff sie stammten, und schickte die Suche am richtigen Ufer entlang.',
  ] },
  id: 'drift-5', name: 'Angespülte Spanten', family: 'drift', site: 'shore',
  profile: { width: 4, length: 3, height: 4, groundProbeReach: 5,
    maxGroundRelief: 5, waterBody: 'ocean', faceWater: 'coast', requiresAccess: true }, trimOffset: 4,
}, p => {
  const { side, timber } = beachFind(p)
  const ribs = p.appearance('Spantenpaare', [2, 3, 4])
  for (let z = 0; z <= ribs * 2; z++) {
    p.post(0, 0, z, timber)
    if (z % 2 === 0) continue
    const width = Math.min(z + 1, 3, ribs * 2 - z + 1)
    p.box(-width, 0, z, width, 0, z, p.palette.wood)
    p.box(side * width, 1, z, side * width, 2, z, timber)
    p.cell(-side * width, 1, z, Block.Driftwood)
  }
  p.cell(0, 1, ribs * 2, Block.BuoyCleat + p.rotation)
  p.treasure(side, 1, -1, [{ id: Block.BuoyCleat, count: 1 }, { id: p.palette.wood, count: ribs }])
})
