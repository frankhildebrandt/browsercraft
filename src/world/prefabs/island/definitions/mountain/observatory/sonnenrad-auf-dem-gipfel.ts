import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { arch } from '../../../parts/arch'
import { ellipse } from '../../../ellipse'

export default definePrefab({
  id: 'observatory-6', name: 'Sonnenrad auf dem Gipfel', family: 'observatory', site: 'mountain',
  profile: prefabProfiles.roomy, trimOffset: 5,
}, prefab => {
  const w = prefab.width + 1, l = prefab.length + 1
  ellipse(w, l, (x, z, d) => {
    prefab.post(x, 0, z, prefab.palette.stone)
    if (d > .55 && (Math.abs(x) > 1 || z < 0))
      prefab.cell(x, 1, z, prefab.palette.trim)
  })
  prefab.post(0, -1, l + 1, prefab.palette.stone)
  const h = Math.ceil(prefab.height / 2)
  prefab.place(arch, [0, 0, -l + 1], { halfWidth: prefab.width - 1, height: h })
  prefab.place(arch, [0, 1, 1], { halfWidth: prefab.width - 1, height: h })
  prefab.box(0, 1, 0, 0, h, 0, prefab.palette.trim)
  prefab.cell(0, h, 0, Block.CompassMosaic)
  prefab.lantern(0, h + 1, 0)
})
