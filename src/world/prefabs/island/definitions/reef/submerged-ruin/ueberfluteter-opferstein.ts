import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'

export default definePrefab({
  id: 'submerged-ruin-3', name: 'Überfluteter Opferstein', family: 'submerged-ruin', site: 'reef',
  profile: prefabProfiles.square, trimOffset: 2,
}, prefab => {
  const w = prefab.width, l = prefab.length + 2
  const { stone, trim } = prefab.palette
  prefab.foundation(w, l)
  for (let z = -l; z <= l; z += 3) {
    for (const x of [-w, w]) {
      const h = 1 + Math.floor(prefab.roll(14, x, z) * prefab.height)
      prefab.box(x, 1, z, x, h, z, stone)
      prefab.cell(x, h + 1, z, trim)
    }
  }
  prefab.box(-1, 1, -1, 1, 1, 1, Block.ShellRelief)
})
