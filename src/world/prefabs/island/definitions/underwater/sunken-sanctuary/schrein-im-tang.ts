import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { arch } from '../../../parts/arch'
import { ellipse } from '../../../ellipse'

export default definePrefab({
  lore: { stories: [
    'Der Tang hatte das Gesicht am Schrein völlig verdeckt. Als der Taucher ihn anhob, löste sich ein winziger Krebs aus der Nische. Er ließ das grüne Tuch für dessen Heimkehr wieder fallen.',
  ] },
  id: 'sunken-sanctuary-8', name: 'Schrein im Tang', family: 'sunken-sanctuary', site: 'reef',
  profile: prefabProfiles.grand, trimOffset: 7,
}, prefab => {
  const w = prefab.width + 1, l = prefab.length + 1
  ellipse(w, l, (x, z, distance) => {
    if (distance < .68 || Math.abs(x) <= 1)
      prefab.post(x, 0, z, prefab.palette.stone)
    else
      prefab.post(x, 1, z, prefab.palette.trim)
  })
  prefab.place(arch, [0, 0, -l + 1], { halfWidth: prefab.width, height: 3 })
  prefab.place(arch, [0, 0, l - 1], { halfWidth: prefab.width, height: 2 })
  for (const x of [-prefab.width + 1, prefab.width - 1]) {
    prefab.post(x, 1, 0, prefab.palette.stone)
    prefab.cell(x, 2, 0, Block.Lanternweed)
  }
  prefab.cell(0, 0, 0, Block.CompassMosaic)
})
