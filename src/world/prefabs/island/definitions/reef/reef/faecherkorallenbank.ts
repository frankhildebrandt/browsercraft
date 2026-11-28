import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { ellipse } from '../../../ellipse'

export default definePrefab({
  lore: { stories: [
    'Der Kartierer wollte die Fächer zählen, doch jeder schräge Blick ergab eine andere Zahl. Seine Tochter zeichnete ihre Schatten. Darauf ließ sich jede Koralle einzeln erkennen.',
  ] },
  id: 'reef-1', name: 'Fächerkorallenbank', family: 'reef', site: 'reef',
  profile: prefabProfiles.compact, trimOffset: 0,
}, prefab => {
  const { width: w, length: l, height: h } = prefab
  ellipse(w + 2, l + 2, (x, z, distance) => {
    const ridge = Math.sin(x * 2 * .47 + z * .65) > .18
    if (prefab.roll(11, x, z) < .46 && !ridge)
      return
    const rise = Math.floor((1 - distance * .7) * (1 + prefab.roll(3, x, z) * h * .48))
    const top = Math.min(0, prefab.ground(x, z) + 1 + rise)
    prefab.post(x, top - 1, z, prefab.palette.stone)
    const coral = ridge ? prefab.palette.growth : prefab.palette.trim
    prefab.cell(x, top, z, coral)
    if (prefab.roll(19, x, z) > .59) {
      const growth = !ridge ? Block.PearlShell : (x + z) % 3 === 0 ? Block.TubeCoral : Block.FanCoral
      prefab.cell(x, top + 1, z, growth)
    }
  })
})
