import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'

export default definePrefab({
  id: 'fallen-log-3', name: 'Gespaltener Riesenstamm', family: 'fallen-log', site: 'forest',
  profile: prefabProfiles.square, trimOffset: 2,
}, prefab => {
  const l = prefab.length + 3
  const { beam, wood, growth } = prefab.palette
  for (let z = -l; z <= l; z++) {
    prefab.post(0, 0, z, beam)
    prefab.cell(0, 1, z, beam)
    if (z > -l && z < l - 1)
      for (const x of [-1, 1])
        prefab.cell(x, 0, z, beam)
    if (prefab.roll(7, 0, z) > .44)
      prefab.cell(0, 2, z, growth)
    else
      prefab.cell(0, 2, z, Block.ShelfFungus)
    if (z % 3 === 0) {
      const side = prefab.roll(8, 0, z) > .5 ? -1 : 1
      prefab.box(0, 1, z, side * 2, 1, z, beam)
      prefab.cell(side * 3, 1, z, growth)
    }
  }
  for (let y = 1; y < Math.min(4, prefab.height); y++) {
    prefab.box(-y, y, -l, y, y, -l, beam)
    prefab.cell(0, y, -l + 1, wood)
  }
})
