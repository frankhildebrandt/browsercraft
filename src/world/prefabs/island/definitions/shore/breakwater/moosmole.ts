import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'

export default definePrefab({
  lore: { stories: [
    'Auf der Moosmole rutschte der Wächter einmal mitsamt seiner Pfeife aus. Er ließ das Moos an einem Ende wachsen und räumte am anderen einen sicheren Weg für alle Füße frei.',
  ] },
  id: 'breakwater-3', name: 'Moosmole', family: 'breakwater', site: 'shore',
  profile: prefabProfiles.square, trimOffset: 2,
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
})
