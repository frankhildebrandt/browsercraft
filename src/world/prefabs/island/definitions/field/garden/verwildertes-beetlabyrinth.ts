import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'

export default definePrefab({
  id: 'garden-5', name: 'Verwildertes Beetlabyrinth', family: 'garden', site: 'field',
  profile: prefabProfiles.deep, trimOffset: 4,
}, prefab => {
  const { width: w, length: l } = prefab
  for (let z = -l; z <= l; z++) {
    const y = Math.floor((z + l) / 3)
    for (let x = -w; x <= w; x++) {
      const wall = Math.abs(x) === w || z === -l || z === l
      const walkway = x === 0 || (z === 0)
      const block = wall ? prefab.palette.trim : walkway ? Block.GardenPaving : Block.TilledEarth
      prefab.post(x, y, z, block)
      if (!wall && !walkway && prefab.roll(16, x, z) > .55)
        prefab.cell(x, y + 1, z, prefab.palette.growth)
    }
  }
})
