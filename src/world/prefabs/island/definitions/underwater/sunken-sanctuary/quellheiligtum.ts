import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { arch } from '../../../parts/arch'
import { ellipse } from '../../../ellipse'

export default definePrefab({
  lore: { stories: [
    'Zum Quellheiligtum brachte man einst leere Krüge. Die älteste Inschrift verspricht keinerlei Wunder. Sie bittet nur darum, den nächsten Krug ebenfalls voll werden zu lassen.',
  ] },
  id: 'sunken-sanctuary-1', name: 'Quellheiligtum', family: 'sunken-sanctuary', site: 'reef',
  profile: prefabProfiles.compact, trimOffset: 0,
}, prefab => {
  const w = prefab.width + 1, l = prefab.length + 1
  ellipse(w, l, (x, z, distance) => {
    if (distance < .68 || Math.abs(x) <= 1)
      prefab.post(x, 0, z, prefab.palette.stone)
    else
      prefab.post(x, 1, z, prefab.palette.trim)
  })
  prefab.place(arch, [0, 0, -l + 1], { halfWidth: prefab.width, height: 2 })
  const layout = prefab.appearance('sanctuary-gates', ['single', 'opposite', 'side'])
  if (layout === 'opposite') prefab.place(arch, [0, 0, l - 1], { halfWidth: prefab.width, height: 2 })
  if (layout === 'side') prefab.place(arch, [w, 0, 0], { halfWidth: prefab.length, height: 2 }, 1)
  for (const x of [-prefab.width + 1, prefab.width - 1]) {
    prefab.post(x, 1, 0, prefab.palette.stone)
    prefab.cell(x, 2, 0, layout === 'side' ? Block.Lanternweed : Block.Starwort)
  }
  prefab.cell(0, 0, 0, Block.CompassMosaic)
})
