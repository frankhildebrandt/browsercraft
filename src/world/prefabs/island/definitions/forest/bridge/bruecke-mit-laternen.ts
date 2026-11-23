import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'

export default definePrefab({
  id: 'bridge-6', name: 'Brücke mit Laternen', family: 'bridge', site: 'forest',
  profile: prefabProfiles.roomy, trimOffset: 5,
}, prefab => {
  const l = prefab.length + 4, w = Math.ceil(prefab.width / 2)
  const profile = prefab.appearance('bridge-profile', ['classic', 'low', 'high'])
  const h = profile === 'low' ? 2 : profile === 'high' ? 4 : 3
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
  const lanternRows = profile === 'classic' ? [0] : profile === 'low' ? [-2, 2] : [-3, 3]
  for (const x of [-w, w]) for (const z of lanternRows) {
    prefab.cell(x, h + 1, z, prefab.palette.beam)
    prefab.lantern(x, h + 2, z)
  }
})
