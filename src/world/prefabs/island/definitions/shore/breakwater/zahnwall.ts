import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'

export default definePrefab({
  lore: { stories: [
    'Man verspottete die ungleichen Zähne der Mauer. Nach dem Sturm blieben zwischen ihnen die Taue eines losgerissenen Boots hängen. Der Besitzer ging fortan selbst zum Ausbessern mit.',
  ] },
  id: 'breakwater-2', name: 'Zahnwall', family: 'breakwater', site: 'shore',
  profile: prefabProfiles.shallow, trimOffset: 1,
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
})
