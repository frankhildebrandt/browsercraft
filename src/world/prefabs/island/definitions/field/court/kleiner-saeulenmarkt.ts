import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { arch } from '../../../parts/arch'

export default definePrefab({
  id: 'court-4', name: 'Kleiner Säulenmarkt', family: 'court', site: 'field',
  profile: prefabProfiles.broad, trimOffset: 3,
}, prefab => {
  const w = prefab.width + 1, l = prefab.length + 1, h = 3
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
  for (const x of [-w, w])
    prefab.lantern(x, h + 1, l - 1)
})
