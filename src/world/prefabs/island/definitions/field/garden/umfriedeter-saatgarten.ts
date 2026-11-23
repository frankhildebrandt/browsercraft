import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'

export default definePrefab({
  id: 'garden-8', name: 'Umfriedeter Saatgarten', family: 'garden', site: 'field',
  profile: prefabProfiles.grand, trimOffset: 7,
}, prefab => {
  const { width: w, length: l } = prefab
  for (let z = -l; z <= l; z++) {
    const y = Math.floor((z + l) / 4)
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
