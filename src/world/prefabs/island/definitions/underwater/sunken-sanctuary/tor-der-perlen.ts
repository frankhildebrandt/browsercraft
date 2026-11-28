import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { arch } from '../../../parts/arch'
import { ellipse } from '../../../ellipse'

export default definePrefab({
  lore: { stories: [
    'Der Wächter des Perlentors verlangte von jedem Gast eine Perle. Seine Tochter ließ Bedürftige für eine Muschelschale durch. Im alten Kassenkrug liegen beide noch durcheinander.',
  ] },
  id: 'sunken-sanctuary-5', name: 'Tor der Perlen', family: 'sunken-sanctuary', site: 'reef',
  profile: prefabProfiles.deep, trimOffset: 4,
}, prefab => {
  const w = prefab.width + 1, l = prefab.length + 1
  ellipse(w, l, (x, z, distance) => {
    if (distance < .68 || Math.abs(x) <= 1)
      prefab.post(x, 0, z, prefab.palette.stone)
    else
      prefab.post(x, 1, z, prefab.palette.trim)
  })
  prefab.place(arch, [0, 0, -l + 1], { halfWidth: prefab.width, height: 2 })
  prefab.place(arch, [0, 0, l - 1], { halfWidth: prefab.width, height: 2 })
  for (const x of [-prefab.width + 1, prefab.width - 1]) {
    prefab.post(x, 1, 0, prefab.palette.stone)
    prefab.cell(x, 2, 0, Block.Starwort)
  }
  prefab.cell(0, 0, 0, Block.CompassMosaic)
})
