import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { arch } from '../../../parts/arch'

export default definePrefab({
  id: 'woodland-ruin-1', name: 'Eingewachsener Wegebogen', family: 'woodland-ruin', site: 'forest',
  profile: prefabProfiles.compact, trimOffset: 0,
}, prefab => {
  const w = prefab.width, l = prefab.length + 1
  prefab.foundation(w, l, Block.MossCobble)
  prefab.place(arch, [0, 0, l], { halfWidth: w, height: Math.max(2, Math.floor(prefab.height / 2)), material: Block.MossCobble })
  for (let z = -l; z < l; z++) {
    for (const x of [-w, w]) {
      const h = Math.floor(prefab.roll(7, x, z) * prefab.height)
      if (!h)
        continue
      prefab.box(x, 1, z, x, h, z, Block.MossCobble)
      if (prefab.roll(8, x, z) > .41)
        prefab.cell(x, h + 1, z, prefab.palette.growth)
    }
  }
})
