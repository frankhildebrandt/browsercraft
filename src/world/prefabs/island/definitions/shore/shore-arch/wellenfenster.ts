import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { arch } from '../../../parts/arch'

export default definePrefab({
  id: 'shore-arch-4', name: 'Wellenfenster', family: 'shore-arch', site: 'shore',
  profile: prefabProfiles.broad, trimOffset: 3,
}, prefab => {
  const w = prefab.width, h = Math.ceil(prefab.height / 2)
  for (let z = -Math.floor(prefab.length / 2); z <= Math.floor(prefab.length / 2); z++) {
    prefab.place(arch, [0, 0, z], { halfWidth: w, height: h })
  }
  prefab.place(arch, [1, 0, prefab.length + 2], { halfWidth: w - 1, height: h - 1 })
})
