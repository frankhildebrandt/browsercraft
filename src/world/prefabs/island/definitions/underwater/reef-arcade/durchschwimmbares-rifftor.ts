import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { arch } from '../../../parts/arch'

export default definePrefab({
  id: 'reef-arcade-1', name: 'Durchschwimmbares Rifftor', family: 'reef-arcade', site: 'reef',
  profile: prefabProfiles.compact, trimOffset: 0,
}, prefab => {
  const w = prefab.width, l = prefab.length + 2
  for (let z = -l; z <= l; z += 3) {
    prefab.place(arch, [0, 0, z], { halfWidth: w, height: 2 })
    for (const x of [-w, w]) {
      prefab.post(x, 0, z + 1, prefab.palette.trim)
      if (prefab.roll(22, x, z) > .15)
        prefab.cell(x, 1, z + 1, Block.RibbonKelp)
    }
  }
  prefab.post(0, 1, -l, Block.ShellRelief)
})
