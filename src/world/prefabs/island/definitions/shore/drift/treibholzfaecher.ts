import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'
import { ellipse } from '../../../ellipse'

export default definePrefab({
  lore: { stories: [
    'Das Treibholz lag wie ein offener Fächer am Strand. Die Lotsin las an seinem Winkel ab, wo der Außenstrom umgeschlagen war. Schon am selben Tag änderte sie ihre Einfahrt.',
  ] },
  id: 'drift-1', name: 'Treibholzfächer', family: 'drift', site: 'shore',
  profile: prefabProfiles.compact, trimOffset: 0,
}, prefab => {
  const { width: w, length: l } = prefab
  ellipse(w + 1, l + 2, (x, z) => {
    if (prefab.roll(12, x, z) < .72)
      return
    const dX = prefab.roll(14, x, z) > .45 ? 1 : 0
    const dZ = 1 - dX
    prefab.post(x, 0, z, prefab.palette.beam)
    prefab.box(x - dX, 0, z - dZ, x + dX, 0, z + dZ, prefab.palette.beam)
    if (prefab.roll(8, x, z) > .5)
      prefab.cell(x, 1, z, Block.Driftwood)
  })
  prefab.post(0, 1, 0, prefab.palette.beam)
  prefab.box(-w, 1, 0, w, 1, 0, prefab.palette.wood)
})
