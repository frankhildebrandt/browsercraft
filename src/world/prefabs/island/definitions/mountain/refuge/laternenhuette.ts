import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { shelter } from '../../../parts/shelter'

export default definePrefab({
  id: 'refuge-7', name: 'Laternenhütte', family: 'refuge', site: 'mountain',
  profile: prefabProfiles.wide, trimOffset: 6,
}, prefab => {
  const w = prefab.width, l = prefab.length, h = Math.max(4, prefab.height - 1)
  prefab.foundation(w, l + 1)
  prefab.place(shelter, [0, 0, 0], { halfWidth: w, halfLength: l, height: h, slope: .58 })
  prefab.box(w - 1, 1, -l + 1, w - 1, h + 2, -l + 1, prefab.palette.stone)
  prefab.post(0, -1, l + 2, prefab.palette.trim)
  prefab.box(-w, 1, l + 1, -w, 1, l + 1, prefab.palette.beam)
})
