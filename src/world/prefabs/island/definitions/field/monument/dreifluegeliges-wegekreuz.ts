import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { arch } from '../../../parts/arch'
import { ellipse } from '../../../ellipse'

export default definePrefab({
  id: 'monument-7', name: 'Dreiflügeliges Wegekreuz', family: 'monument', site: 'field',
  profile: prefabProfiles.wide, trimOffset: 6,
}, prefab => {
  const { width: w, length: l, height: h } = prefab
  ellipse(w + 1, l + 1, (x, z) => prefab.post(x, 0, z, prefab.palette.stone))
  prefab.place(arch, [0, 0, 0], { halfWidth: w - 1, height: Math.ceil(h / 2) })
  prefab.place(arch, [0, 0, l], { halfWidth: w - 1, height: 2 })
  prefab.cell(0, 0, 0, Block.CompassMosaic)
  for (const z of [-l, l])
    prefab.cell(0, 1, z, prefab.palette.trim)
})
