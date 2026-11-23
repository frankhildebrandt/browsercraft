import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'

export default definePrefab({
  id: 'bridge-5', name: 'Waldbrückchen', family: 'bridge', site: 'forest',
  profile: prefabProfiles.deep, trimOffset: 4,
}, prefab => {
  const l = prefab.length + 4, w = Math.ceil(prefab.width / 2), h = 2
  for (let z = -l; z <= l; z++) {
    const deck = Math.min(h, l + 1 - Math.abs(z))
    prefab.box(-w, deck, z, w, deck, z, prefab.palette.wood)
    for (const x of [-w, w]) {
      if (z % 3 === 0 || deck < h || Math.abs(z) === l)
        prefab.post(x, deck, z, prefab.palette.beam)
      if (deck > 1 && prefab.roll(11, x, z) > .14)
        prefab.cell(x, deck + 1, z, prefab.palette.beam)
    }
  }
  for (const x of [-w, w]) {
    prefab.cell(x, h + 1, 0, prefab.palette.beam)
    prefab.lantern(x, h + 2, 0)
  }
})
