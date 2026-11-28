import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { ellipse } from '../../../ellipse'

export default definePrefab({
  lore: { stories: [
    'Das Strandgras hielt einen glatten Riemen fest. Ein Junge nahm ihn zum Rudern und gab ihn zurück, als sein alter Besitzer ihm die eingeritzten Längenmaße zeigen konnte.',
  ] },
  id: 'drift-6', name: 'Holz im Strandgras', family: 'drift', site: 'shore',
  profile: prefabProfiles.roomy, trimOffset: 5,
}, prefab => {
  const { width: w, length: l } = prefab
  ellipse(w + 1, l + 2, (x, z, distance) => {
    if (prefab.roll(12, x, z) < .72 || distance < .25)
      return
    const dX = prefab.roll(14, x, z) > .45 ? 1 : 0
    const dZ = 1 - dX
    prefab.post(x, 0, z, prefab.palette.beam)
    prefab.box(x - dX, 0, z - dZ, x + dX, 0, z + dZ, prefab.palette.beam)
    if (prefab.roll(8, x, z) > .5)
      prefab.cell(x, 1, z, Block.Driftwood)
    else
      prefab.cell(x, 1, z, Block.PearlShell)
  })
  prefab.post(0, 1, 0, prefab.palette.beam)
  prefab.box(-w, 1, 0, w, 1, 0, prefab.palette.wood)
})
