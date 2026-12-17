import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { boatFrame } from '../../../parts/boat-frame'

export default definePrefab({
  lore: { stories: [
    'Der Kutter saß hoch im Sand, als sein Kapitän die Mannschaft auszahlte. Keiner ging. Bei der nächsten Springflut schoben sie das Schiff gemeinsam wieder frei.',
  ] },
  id: 'wreck-1', name: 'Gestrandeter Kutter', family: 'wreck', site: 'shallows',
  profile: { width: 2, length: 6, height: 9, groundProbeReach: 6, minimumWaterDepth: 4 }, trimOffset: 0,
}, p => {
  const { y, side, l } = boatFrame(p, 'cutter', 2, 4)
  const h = p.appearance('Fockmast', [3, 5, 6])
  p.box(0, y + 1, -2, 0, y + h, -2, p.palette.beam)
  p.box(-1, y + h, -2, 1, y + h, -2, Block.TarredTimber)
  p.cell(1, y + h - 1, -2, Block.HangingLantern)
  for (const x of [-1, 1]) p.box(x, y + 1, l - 2, x, y + 3, l, p.palette.wood)
  p.box(-1, y + 3, l - 2, 1, y + 3, l, Block.OchrePanel)
  p.cell(0, y + 1, l, Block.ShipWheel + p.rotation)
  p.treasure(-side, y + 1, 0, [{ id: Block.SilverRelief, count: 1 }, { id: Block.RopeCoil, count: 2 }])
})
