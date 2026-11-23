import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { arch } from '../../../parts/arch'

export default definePrefab({
  id: 'rock-window-3', name: 'Felsnadelpaar', family: 'rock-window', site: 'mountain',
  profile: prefabProfiles.square, trimOffset: 2,
}, prefab => {
  const w = prefab.width, l = Math.ceil(prefab.length / 2), h = Math.ceil(prefab.height / 2)
  for (let z = -l; z <= l; z++) {
    prefab.place(arch, [0, 0, z], { halfWidth: w - Number(z === l && w > 2), height: h })
    for (const side of [-1, 1])
      prefab.post(side * w, h - 1, z, prefab.palette.stone)
  }
})
