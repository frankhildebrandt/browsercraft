import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { prefabProfiles } from '../../../prefab-profile'

export default definePrefab({
  lore: { stories: [
    'Unter der gekenterten Barkasse blieb eine Luftblase. Die Feuerwehr hörte jemanden gegen den Rumpf klopfen. Gerettet wurde der Schiffskoch samt seiner angebrannten Pfanne.',
  ] },
  id: 'wreck-5', name: 'Gekenterte Barkasse', family: 'wreck', site: 'shallows',
  profile: prefabProfiles.deep, trimOffset: 4,
}, prefab => {
  const w = prefab.width, l = prefab.length + 3
  const { wood, beam } = prefab.palette
  for (let z = -l; z <= l; z++) {
    const half = Math.max(0, w - Math.floor(Math.abs(z / l) ** 2 * w))
    const lift = Number(z >= l - 2) + Number(z === l)
    prefab.post(0, lift, z, beam)
    for (let x = -half; x <= half; x++) {
      if (prefab.roll(8, x, z) > .17)
        prefab.cell(x, lift, z, prefab.roll(13, x, z) > .47 ? Block.Driftwood : wood)
    }
    for (const x of [-half, half]) {
      if (prefab.roll(10, x, z) < .25 + (x > 0 ? .18 : 0))
        continue
      prefab.box(x, lift + 1, z, x, lift + 2, z, beam)
    }
  }
  const mast = prefab.height - 1
  prefab.box(0, 1, -1, 0, mast, -1, beam)
  prefab.box(-2, mast - 1, -1, 1, mast - 1, -1, wood)
  prefab.box(-2, mast - 3, -1, -1, mast - 2, -1, prefab.palette.trim)
  prefab.cell(0, 2, l - 2, Block.RopeCoil)
})
