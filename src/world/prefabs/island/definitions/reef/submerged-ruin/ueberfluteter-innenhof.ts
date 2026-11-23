import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { arch } from '../../../parts/arch'

export default definePrefab({
  id: 'submerged-ruin-7', name: 'Überfluteter Innenhof', family: 'submerged-ruin', site: 'reef',
  profile: prefabProfiles.wide, trimOffset: 6,
}, prefab => {
  const w = prefab.width, l = prefab.length + 2
  prefab.foundation(w, l)
  for (let z = -l; z <= l; z += 3) prefab.place(arch, [0, 0, z], { halfWidth: w, height: 2 })
  prefab.box(-1, 1, -1, 1, 1, 1, Block.ShellRelief)
})
