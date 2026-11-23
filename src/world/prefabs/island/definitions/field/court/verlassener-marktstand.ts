import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { arch } from '../../../parts/arch'

export default definePrefab({
  id: 'court-2', name: 'Verlassener Marktstand', family: 'court', site: 'field',
  profile: prefabProfiles.shallow, trimOffset: 1,
}, prefab => {
  const w = prefab.width + 1, l = prefab.length + 1, h = 4
  prefab.foundation(w, l, prefab.palette.stone)
  prefab.cell(0, 0, 0, Block.CompassMosaic)
  for (const z of [-l, l]) {
    prefab.place(arch, [0, 0, z], { halfWidth: w - 1, height: h - 1 })
    prefab.box(-w, h, z, w, h, z, prefab.palette.trim)
  }
  for (let z = -l; z <= l; z += 2)
    for (const x of [-w, w]) {
      prefab.box(x, 1, z, x, h - 1, z, prefab.palette.stone)
      prefab.cell(x, h, z, prefab.palette.trim)
      if (prefab.roll(11, x, z) > .6)
        prefab.cell(x, h + 1, z, prefab.palette.wood)
    }
})
