import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'

export default definePrefab({
  lore: { stories: [
    'Von der Terrasse sah der Wächter eine ungewöhnlich dunkle Welle. Es war ein Floß aus den Trümmern eines Hauses. Die Familie darauf hörte seine Glocke rechtzeitig.',
  ] },
  id: 'breakwater-7', name: 'Wachterrasse', family: 'breakwater', site: 'shore',
  profile: prefabProfiles.wide, trimOffset: 6,
}, prefab => {
  const { width: w, length: l } = prefab
  for (let x = -w - 1; x <= w + 1; x++) {
    const edge = Math.max(1, 1 + Math.round((x / w) ** 2 * l / 2))
    const height = Math.floor(1 + prefab.roll(21, x) * 4)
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
