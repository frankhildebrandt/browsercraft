import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { shelter } from '../../../parts/shelter'

export default definePrefab({
  lore: { stories: [
    'Als der Fischer erkrankte, legten die Kunden Münzen auf seinen leeren Stand. Der erste Fang nach der Genesung ging in kleinen Päckchen an ihre Türen.',
  ] },
  id: 'shore-pavilion-6', name: 'Leerer Fischstand', family: 'shore-pavilion', site: 'shore',
  profile: prefabProfiles.roomy, trimOffset: 5,
}, prefab => {
  const w = prefab.width, l = prefab.length, h = Math.max(4, prefab.height - 1)
  prefab.foundation(w, l + 1, prefab.palette.stone)
  prefab.place(shelter, [0, 0, 0], { halfWidth: w, halfLength: l, height: h, slope: 1 })
  prefab.box(-w + 1, 1, -l + 1, w - 1, 1, -l + 1, prefab.palette.trim)
  for (const x of [-w, w]) {
    prefab.post(x, 0, l + 2, prefab.palette.wood)
    prefab.lantern(x, 1, l + 2)
  }
})
