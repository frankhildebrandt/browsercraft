import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'

export default definePrefab({
  lore: { stories: [
    'Am Lotsenpier fehlte die äußerste Sprosse. Ein pensionierter Lotse tauchte hinunter und ersetzte sie, obwohl längst kein Schiff mehr anlegte. Den nächsten Taucher wollte er nicht hängen lassen.',
  ] },
  id: 'drowned-berth-7', name: 'Reste eines Lotsenpiers', family: 'drowned-berth', site: 'reef',
  profile: prefabProfiles.wide, trimOffset: 6,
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
