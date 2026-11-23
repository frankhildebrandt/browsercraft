import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { ellipse } from '../../../ellipse'
import { tier } from '../../../parts/tier'

export default definePrefab({
  id: 'monument-2', name: 'Wanderermal', family: 'monument', site: 'field',
  profile: prefabProfiles.shallow, trimOffset: 1,
}, prefab => {
  const { width: w, length: l, height: h } = prefab
  ellipse(w + 1, l + 1, (x, z) => prefab.post(x, 0, z, prefab.palette.stone))
  prefab.place(tier, [0, 0, 0], { halfWidth: 1, height: h })
  prefab.cell(0, 0, 0, Block.CompassMosaic)
  for (const z of [-l, l])
    prefab.cell(0, 1, z, prefab.palette.trim)
})
