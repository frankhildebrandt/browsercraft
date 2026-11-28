import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { shelter } from '../../../parts/shelter'

export default definePrefab({
  lore: { stories: [
    'Die Mönche teilten bei Sturm ihre Suppe mit Schiffbrüchigen. Einer kam im Sommer als Koch zurück. Seitdem schmeckte sie endlich auch bei ruhigem Wetter.',
  ] },
  id: 'shore-pavilion-5', name: 'Küstenkloster', family: 'shore-pavilion', site: 'shore',
  profile: prefabProfiles.deep, trimOffset: 4,
}, prefab => {
  const w = prefab.width, l = prefab.length, h = Math.max(4, prefab.height - 1)
  prefab.foundation(w, l + 1, prefab.palette.stone)
  prefab.place(shelter, [0, 0, 0], { halfWidth: w, halfLength: l, height: h, slope: .58 })
  prefab.box(-w + 1, 1, -l + 1, w - 1, 1, -l + 1, prefab.palette.trim)
  for (const x of [-w, w]) {
    prefab.post(x, 0, l + 2, prefab.palette.wood)
    prefab.lantern(x, 1, l + 2)
  }
})
