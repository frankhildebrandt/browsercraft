import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { shelter } from '../../../parts/shelter'

export default definePrefab({
  lore: { stories: [
    'Die Haltestelle hatte lange keine Tafel. Die Fährfrau legte für jede verbleibende Fahrt einen Stein auf die Bank. Wer den letzten sah, wusste, dass er heute mitmusste.',
  ] },
  id: 'shore-pavilion-4', name: 'Haltestelle am Flachwasser', family: 'shore-pavilion', site: 'shore',
  profile: prefabProfiles.broad, trimOffset: 3,
}, prefab => {
  const w = prefab.width, l = prefab.length, h = Math.max(4, prefab.height - 1)
  prefab.foundation(w, l + 1, prefab.palette.stone)
  prefab.place(shelter, [0, 0, 0], { halfWidth: w, halfLength: l, height: h, slope: 1 })
  prefab.box(-w + 1, 1, -l + 1, w - 1, 1, -l + 1, prefab.palette.trim)
  for (const x of [-w, w]) {
    prefab.post(x, 0, l + 2, prefab.palette.wood)
  }
})
