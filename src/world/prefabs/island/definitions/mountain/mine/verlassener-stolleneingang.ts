import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'

export default definePrefab({
  id: 'mine-1', name: 'Verlassener Stolleneingang', family: 'mine', site: 'mountain',
  profile: prefabProfiles.compact, trimOffset: 0,
}, prefab => {
  const { stone, wood, trim, beam } = prefab.palette
  const l = prefab.length + 2, w = prefab.width
  prefab.foundation(w, l)
  for (let z = -l; z <= 1; z++) {
    for (const x of [-w, w])
      prefab.box(x, 1, z, x, 4, z, stone)
    prefab.box(-w + 1, 4, z, w - 1, 4 + Number(z < -1), z, stone)
    if ((z + l) % 3 === 0) {
      const edge = w - 1
      for (const x of [-edge, edge])
        prefab.box(x, 1, z, x, 3, z, beam)
      prefab.box(-edge, 3, z, edge, 3, z, beam)
    }
  }
  for (let z = -l; z < l; z++) {
    prefab.cell(0, 1, z, z % 2 ? trim : wood)
    if (z < 1 && prefab.roll(12, 0, z) > .57)
      prefab.cell(w - 1, 2, z, trim)
  }
  prefab.lantern(w - 1, 2, 1)
})
