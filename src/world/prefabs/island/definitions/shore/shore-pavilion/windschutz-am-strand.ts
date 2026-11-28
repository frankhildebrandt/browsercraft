import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { shelter } from '../../../parts/shelter'

export default definePrefab({
  lore: { stories: [
    'Im Windschutz sammelten sich nach dem Sturm die verlorenen Mützen. Die Fischer steckten sie auf Stangen. Von weitem sah es aus, als winke den Booten das ganze Dorf.',
  ] },
  id: 'shore-pavilion-3', name: 'Windschutz am Strand', family: 'shore-pavilion', site: 'shore',
  profile: prefabProfiles.square, trimOffset: 2,
}, prefab => {
  const w = prefab.width, l = prefab.length, h = Math.max(4, prefab.height - 1)
  prefab.foundation(w, l + 1, prefab.palette.stone)
  prefab.place(shelter, [0, 0, 0], { halfWidth: w, halfLength: l, height: h, slope: .58 })
  prefab.box(-w + 1, 1, -l + 1, w - 1, 1, -l + 1, prefab.palette.trim)
  for (const x of [-w, w]) {
    prefab.post(x, 0, l + 2, prefab.palette.wood)
  }
})
