import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { shelter } from '../../../parts/shelter'

export default definePrefab({
  lore: { stories: [
    'In der Laube saß eine Stickerin mit zu wenig Licht zum Arbeiten. Die Fischer strichen ihr einen Tisch weiß. Seitdem konnte sie am Strand bis tief ins Abendrot nähen.',
  ] },
  id: 'shore-pavilion-1', name: 'Strandlaube', family: 'shore-pavilion', site: 'shore',
  profile: prefabProfiles.compact, trimOffset: 0,
}, prefab => {
  const w = prefab.width, l = prefab.length, h = Math.max(4, prefab.height - 1)
  prefab.foundation(w, l + 1, prefab.palette.stone)
  prefab.place(shelter, [0, 0, 0], { halfWidth: w, halfLength: l, height: h, slope: .58 })
  prefab.box(-w + 1, 1, -l + 1, w - 1, 1, -l + 1, prefab.palette.trim)
  for (const x of [-w, w]) {
    prefab.post(x, 0, l + 2, prefab.palette.wood)
  }
})
