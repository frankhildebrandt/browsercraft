import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'

export default definePrefab({
  id: 'breakwater-1', name: 'Steinschüttung am Watt', family: 'breakwater', site: 'shore',
  profile: prefabProfiles.compact, trimOffset: 0,
}, prefab => {
  const { width: w, length: l } = prefab
  for (let x = -w - 1; x <= w + 1; x++) {
    const edge = Math.max(1, 1 + Math.round((x / w) ** 2 * l / 2))
    const height = Math.floor(1 + prefab.roll(21, x) * 2)
    for (let z = -edge; z <= edge; z++) {
      const top = Math.max(0, height - Math.abs(z))
      prefab.post(x, top, z, prefab.palette.stone)
      if (top > 0)
        prefab.cell(x, top, z, prefab.palette.trim)
    }
  }
})
