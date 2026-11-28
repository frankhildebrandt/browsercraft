import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'

export default definePrefab({
  lore: { stories: [
    'Nach dem Einsturz fanden die Maurer in der Mauer einen hohlen Krug. Darin lag der Lohnzettel ihres Großvaters. Sie legten beim Wiederaufbau ihren eigenen dazu.',
  ] },
  id: 'breakwater-6', name: 'Verstürzte Gezeitenmauer', family: 'breakwater', site: 'shore',
  profile: prefabProfiles.roomy, trimOffset: 5,
}, prefab => {
  const { width: w, length: l } = prefab
  for (let x = -w - 1; x <= w + 1; x++) {
    const edge = Math.max(1, 1 + Math.round((x / w) ** 2 * l / 2))
    const height = Math.floor(1 + prefab.roll(21, x) * 3)
    for (let z = -edge; z <= edge; z++) {
      const top = Math.max(0, height - Math.abs(z))
      prefab.post(x, top, z, prefab.palette.stone)
      if (top > 0)
        prefab.cell(x, top, z, prefab.palette.trim)
    }
  }
  for (let z = 1; z <= 4; z++)
    prefab.post(0, 2 - z, z, prefab.palette.stone)
})
