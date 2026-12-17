import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { boatFrame } from '../../../parts/boat-frame'

export default definePrefab({
  lore: { stories: [
    'Zwischen den Spanten des Lastkahns wuchs ein kleiner Fischschwarm auf. Der ehemalige Schiffer fuhr jeden Sonntag zum Wrack und sah nach seiner neuen Ladung.',
  ] },
  id: 'wreck-4', name: 'Skelett eines Lastkahns', family: 'wreck', site: 'shallows',
  profile: { width: 4, length: 8, height: 9, groundProbeReach: 8, minimumWaterDepth: 4 }, trimOffset: 3,
}, p => {
  const { y, side, l } = boatFrame(p, 'ribs', 4, 6)
  const coral = p.appearance('Bewuchs', ['Fächer', 'Röhren']) === 'Fächer' ? Block.FanCoral : Block.TubeCoral
  for (let z = -l; z <= l; z += 2) {
    p.cell(0, y + 1, z, z === 0 ? Block.Water : Block.Lanternweed)
    if (z !== 0 && z % 2 === 0) p.cell(side * 3, y + 1, z, coral)
  }
  p.box(-3, y + 1, -l, 3, y + 1, -l, Block.Driftwood)
  p.cell(2 * side, y + 1, 2, Block.FreightCrate)
  p.treasure(-side * 2, y + 1, 0, [{ id: coral, count: 2 }, { id: Block.RopeCoil, count: 2 }])
})
