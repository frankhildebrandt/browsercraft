import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { ellipse } from '../../../ellipse'

export default definePrefab({
  lore: { stories: [
    'Der Mond schien so hell durch den Bogen, dass ein Steuermann ihn für die Hafeneinfahrt hielt. Eine Taucherin winkte ihn zurück. Seither lernte hier jeder Lotse auch die Unterwasserkarte.',
  ] },
  id: 'reef-4', name: 'Mondkorallenbogen', family: 'reef', site: 'reef',
  profile: prefabProfiles.broad, trimOffset: 3,
}, prefab => {
  const { width: w, length: l, height: h } = prefab
  ellipse(w + 2, l + 2, (x, z, distance) => {
    const ridge = Math.sin(x * 5 * .47 + z * .65) > .18
    if (prefab.roll(11, x, z) < .46 && !ridge)
      return
    const rise = Math.floor((1 - distance * .7) * (1 + prefab.roll(3, x, z) * h * .48))
    const top = Math.min(0, prefab.ground(x, z) + 1 + rise)
    prefab.post(x, top - 1, z, prefab.palette.stone)
    const coral = ridge ? prefab.palette.growth : prefab.palette.trim
    prefab.cell(x, top, z, coral)
    if (prefab.roll(19, x, z) > .59) {
      const growth = !ridge ? Block.PearlShell : (x + z + 3) % 3 === 0 ? Block.TubeCoral : Block.FanCoral
      prefab.cell(x, top + 1, z, growth)
    }
  })
})
