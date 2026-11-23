import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { ellipse } from '../../../ellipse'

export default definePrefab({
  id: 'kiln-8', name: 'Alter Hüttenplatz', family: 'kiln', site: 'field',
  profile: prefabProfiles.grand, trimOffset: 7,
}, prefab => {
  const { width: w, length: l, height: h } = prefab
  const { stone, trim } = prefab.palette
  ellipse(w, l + 1, (x, z, d) => {
    prefab.post(x, 0, z, stone)
    if (d < .46 || (Math.abs(x) <= 1 && z > 0))
      return
    prefab.box(x, 1, z, x, h - 1, z, stone)
    prefab.cell(x, h, z, trim)
  })
  ellipse(Math.max(1, w - 1), l, (x, z) => prefab.cell(x, h, z, trim))
  for (const x of [-1, 1]) {
    prefab.box(x, h + 1, -1, x, h + 2 + 1, -1, stone)
  }
  prefab.cell(0, 0, 0, Block.Emberstone)
})
