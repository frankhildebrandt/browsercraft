import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { arch } from '../../../parts/arch'

export default definePrefab({ id: 'landmark-reef-gallery', name: 'Versunkene Arkadengalerie', site: 'reef', family: 'reef-landmark', landmark: true,
  profile: { width: 6, length: 6, height: 6, groundProbeReach: 9 }, trimOffset: 3 }, p => {
  const vaulted = p.appearance('Galerie', ['Doppelgang', 'Kreuzgang']) === 'Kreuzgang'
  const { width: w, length: l, palette } = p
  p.foundation(w, l, palette.stone)
  for (const z of [-l, 0, l]) p.place(arch, [0, 0, z], { halfWidth: 3, height: 3 })
  for (const x of [-w, w]) {
    if (vaulted) p.place(arch, [x, 0, 0], { halfWidth: 3, height: 3 }, 1)
    for (const z of [-l, 0, l]) {
      p.post(x, 1, z, Block.Travertine)
      p.cell(x, 2, z, Block.SeaBeacon)
    }
  }
  for (const x of [-2, 2]) for (let z = -l + 1; z < l; z += 2) {
    p.cell(x, 1, z, p.roll(168, x, z) < .45 ? Block.Lanternweed : Block.Starwort)
  }
})
