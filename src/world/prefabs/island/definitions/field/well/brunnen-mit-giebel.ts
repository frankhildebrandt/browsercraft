import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { ellipse } from '../../../ellipse'
import { roof } from '../../../parts/roof'

export default definePrefab({
  id: 'well-8', name: 'Brunnen mit Giebel', family: 'well', site: 'field',
  profile: prefabProfiles.grand, trimOffset: 7,
}, prefab => {
  const w = 2, h = Math.max(4, prefab.height - 1)
  const { stone, wood, trim } = prefab.palette
  ellipse(w + 2, w + 2, (x, z) => prefab.post(x, 0, z, stone))
  for (let z = -w; z <= w; z++)
    for (let x = -w; x <= w; x++) {
      const edge = Math.max(Math.abs(x), Math.abs(z)) === w
      prefab.cell(x, 1, z, edge ? stone : Block.Water)
      if (edge)
        prefab.cell(x, 2, z, trim)
    }
  for (const x of [-w - 1, w + 1])
    prefab.post(x, h, 0, wood)
  prefab.place(roof, [0, h, 0], { halfWidth: w, halfLength: 2, slope: 1 })
  prefab.lantern(w + 1, h + 1, 0)
})
