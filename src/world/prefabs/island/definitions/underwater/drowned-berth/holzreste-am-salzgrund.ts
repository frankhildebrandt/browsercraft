import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'

export default definePrefab({
  lore: { stories: [
    'Die Holzreste lagen seit Jahren im Salz und hielten noch zusammen. Ein Schreiner nahm nur einen Splitter mit. An ihm erkannte er das Verfahren, das seine Meisterin ihm nie aufgeschrieben hatte.',
  ] },
  id: 'drowned-berth-4', name: 'Holzreste am Salzgrund', family: 'drowned-berth', site: 'reef',
  profile: prefabProfiles.broad, trimOffset: 3,
}, prefab => {
  const w = prefab.width, l = prefab.length + 2
  for (let z = -l; z <= l; z += 2) {
    for (const x of [-w, w]) {
      const top = 1 + Math.floor(prefab.roll(24, x, z) * (prefab.height / 2 + 1))
      prefab.post(x, top, z, prefab.palette.beam)
      if (prefab.roll(27, x, z) > .48)
        prefab.cell(x, top + 1, z, Block.PearlShell)
    }
    if (prefab.roll(26, 0, z) > .35) {
      prefab.box(-w, 0, z, w, 0, z, Block.Driftwood)
      if (z % 3 === 0)
        prefab.cell(0, 1, z, Block.RopeCoil)
    }
  }
  prefab.box(-w, 1, l, w, 1, l, prefab.palette.beam)
})
