import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { ellipse } from '../../../ellipse'

export default definePrefab({
  lore: { stories: [
    'Die Taucher zählten im Sternkorallenfeld früher ihre Atemzüge. Einer blieb bei einem geknickten Arm des größten Sterns hängen. Seitdem führt der sichere Kurs außen herum.',
  ] },
  id: 'reef-6', name: 'Sternkorallenfeld', family: 'reef', site: 'reef',
  profile: prefabProfiles.roomy, trimOffset: 5,
}, prefab => {
  const { width: w, length: l, height: h } = prefab
  ellipse(w + 2, l + 2, (x, z, distance) => {
    const ridge = Math.sin(x * 7 * .47 + z * .65) > .18
    if (prefab.roll(11, x, z) < .46 && !ridge)
      return
    const rise = Math.floor((1 - distance * .7) * (1 + prefab.roll(3, x, z) * h * .48))
    const top = Math.min(0, prefab.ground(x, z) + 1 + rise)
    prefab.post(x, top - 1, z, prefab.palette.stone)
    const coral = ridge ? prefab.palette.growth : prefab.palette.trim
    prefab.cell(x, top, z, coral)
    if (prefab.roll(19, x, z) > .59) {
      const growth = !ridge ? Block.PearlShell : (x + z + 5) % 3 === 0 ? Block.TubeCoral : Block.FanCoral
      prefab.cell(x, top + 1, z, growth)
    }
  })
})
