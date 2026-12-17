import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { boatFrame } from '../../../parts/boat-frame'

export default definePrefab({
  lore: { stories: [
    'Unter der gekenterten Barkasse blieb eine Luftblase. Die Feuerwehr hörte jemanden gegen den Rumpf klopfen. Gerettet wurde der Schiffskoch samt seiner angebrannten Pfanne.',
  ] },
  id: 'wreck-5', name: 'Gekenterte Barkasse', family: 'wreck', site: 'shallows',
  profile: { width: 3, length: 7, height: 9, groundProbeReach: 7, minimumWaterDepth: 4 }, trimOffset: 4,
}, p => {
  const { y, side, l } = boatFrame(p, 'capsized', 3, 5)
  const pocket = p.appearance('Luftblase', ['Im Bug', 'Im Heck']) === 'Im Bug' ? -2 : 2
  p.box(-1, y + 2, pocket - 1, 1, y + 2, pocket + 1, Block.Air)
  p.cell(0, y + 1, -pocket, Block.CeramicJug)
  p.box(0, y + 1, l, 0, y + 3, l, Block.TarredTimber)
  p.cell(0, y + 4, l, Block.BuoyCleat + p.rotation)
  p.treasure(-side, y + 1, 0, [{ id: Block.CeramicJug, count: 1 }, { id: Block.PlaceSetting, count: 3 }])
})
