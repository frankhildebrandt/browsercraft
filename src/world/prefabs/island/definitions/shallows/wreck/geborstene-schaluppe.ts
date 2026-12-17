import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { boatFrame } from '../../../parts/boat-frame'

export default definePrefab({
  lore: { stories: [
    'Die Schaluppe brach an der Naht in zwei Hälften. Die Matrosen banden sie nebeneinander und erreichten wie auf einem Floß den Strand. Nur der alte Name blieb zweigeteilt.',
  ] },
  id: 'wreck-2', name: 'Geborstene Schaluppe', family: 'wreck', site: 'shallows',
  profile: { width: 4, length: 7, height: 9, groundProbeReach: 7, minimumWaterDepth: 4 }, trimOffset: 1,
}, p => {
  const { y, side, l } = boatFrame(p, 'split', 2, 5)
  const lash = p.appearance('Verbindung', ['Steg', 'Nur Taue'])
  for (const x of [0, -side]) {
    p.cell(x, y + 1, 1, Block.RopeCoil)
    p.cell(x + side * 2, y + 1, 3, Block.RopeCoil)
  }
  if (lash === 'Steg') p.box(0, y, 2, side, y, 2, Block.Driftwood)
  p.box(side, y + 1, l, 3 * side, y + 1, l, Block.CoralCeramic)
  p.box(0, y + 1, -l, 0, y + 2, -l, Block.CoralCeramic)
  p.treasure(-side, y + 1, -1, [{ id: Block.CoralCeramic, count: 3 }, { id: Block.RopeCoil, count: 3 }])
})
