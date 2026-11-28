import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'

export default definePrefab({
  lore: { stories: [
    'Beim Setzen des alten Wellenbrechers verschluckte die Flut täglich den letzten Stein. Erst die kleinste Maurerin passte unter den Überhang und fand die Lücke im Fundament.',
  ] },
  id: 'breakwater-4', name: 'Alter Wellenbrecher', family: 'breakwater', site: 'shore',
  profile: prefabProfiles.broad, trimOffset: 3,
}, prefab => {
  const { width: w, length: l } = prefab
  for (let x = -w - 1; x <= w + 1; x++) {
    const edge = Math.max(1, 1 + Math.round((x / w) ** 2 * l / 2))
    const height = Math.floor(1 + prefab.roll(21, x) * 5)
    for (let z = -edge; z <= edge; z++) {
      const top = Math.max(0, height - Math.abs(z))
      prefab.post(x, top, z, prefab.palette.stone)
      if (top > 0)
        prefab.cell(x, top, z, prefab.palette.trim)
    }
  }
})
