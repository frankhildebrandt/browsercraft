import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { ellipse } from '../../../ellipse'

export default definePrefab({
  lore: { stories: [
    'Ein Färber wollte dem Purpurgarten seine schönste Farbe abkaufen. Die Führerin brachte nur eine Zeichnung zurück. Er hing sie auf und ließ die Korallen leben.',
  ] },
  id: 'reef-2', name: 'Purpurgarten', family: 'reef', site: 'reef',
  profile: prefabProfiles.shallow, trimOffset: 1,
}, prefab => {
  const { width: w, length: l, height: h } = prefab
  ellipse(w + 2, l + 2, (x, z, distance) => {
    const ridge = Math.sin(x * 3 * .47 + z * .65) > .18
    if (prefab.roll(11, x, z) < .46 && !ridge)
      return
    const rise = Math.floor((1 - distance * .7) * (1 + prefab.roll(3, x, z) * h * .48))
    const top = Math.min(0, prefab.ground(x, z) + 1 + rise)
    prefab.post(x, top - 1, z, prefab.palette.stone)
    const coral = ridge ? prefab.palette.growth : prefab.palette.trim
    prefab.cell(x, top, z, coral)
    if (prefab.roll(19, x, z) > .59) {
      const growth = !ridge ? Block.PearlShell : (x + z + 1) % 3 === 0 ? Block.TubeCoral : Block.FanCoral
      prefab.cell(x, top + 1, z, growth)
    }
  })
})
