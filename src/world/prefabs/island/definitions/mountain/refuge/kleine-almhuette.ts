import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { shelter } from '../../../parts/shelter'

export default definePrefab({
  id: 'refuge-3', name: 'Kleine Almhütte', family: 'refuge', site: 'mountain',
  profile: prefabProfiles.square, trimOffset: 2,
}, prefab => {
  const w = prefab.width, l = prefab.length, h = Math.max(4, prefab.height - 1)
  const style = prefab.appearance('hut-layout', ['classic', 'steep-roof', 'covered-porch'])
  const slope = style === 'steep-roof' ? 1.15 : .58
  prefab.foundation(w, l + 1)
  prefab.place(shelter, [0, 0, 0], { halfWidth: w, halfLength: l, height: h, slope })
  const chimneyTop = h + (style === 'steep-roof' ? 4 : 2)
  prefab.box(w - 1, 1, -l + 1, w - 1, chimneyTop, -l + 1, prefab.palette.stone)
  prefab.post(0, -1, l + 2, prefab.palette.trim)
  if (style === 'covered-porch') {
    const { beam, stone, wood, trim } = prefab.palette
    prefab.box(-w, 0, l + 1, w, 0, l + 3, wood)
    for (const x of [-w, w]) {
      prefab.post(x, -1, l + 3, stone)
      prefab.box(x, 1, l + 3, x, h - 1, l + 3, beam)
    }
    prefab.box(-w - 1, h - 1, l + 2, w + 1, h - 1, l + 3, trim)
    prefab.lantern(-w + 1, h - 2, l + 3)
  }
})
