import { Block } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { workingPier, pierCanopy } from '../../../parts/working-pier'

export default definePrefab({
  lore: { stories: [
    'Die Vogelwartin zählte jahrelang nur Flügelpaare. Als ein verletztes Tier den Sommer blieb, führte sie für den ersten Wintergast eine eigene Spalte ein.',
  ] },
  id: 'stilt-house-7', name: 'Seevogelstation', family: 'stilt-house', residents: ['fisher'], site: 'shallows',
  profile: { width: 4, length: 4, height: 8, groundProbeReach: 7, faceWater: true, minimumWaterDepth: 2 }, trimOffset: 6,
}, p => {
  const worn = p.appearance('Erhaltung', ['Frisch geteert', 'Ausgebessert']) === 'Ausgebessert'
  workingPier(p, 4, 4, worn)
  const nests = p.appearance('Nisthilfen', [2, 3, 4])
  p.place(pierCanopy, [-1, 1, -2], { halfWidth: 2, halfLength: 2, wall: -1, steep: false })
  p.cell(0, 1, -3, Block.ChartPlinth)
  p.cell(-2, 1, -3, Block.Bookcase)
  p.cell(-1, 1, -1, Block.WoodenSeat)
  for (let i = 0; i < nests; i++) {
    const z = i * 2 - 3, h = 3 + i % 2
    p.post(4, h, z, p.palette.beam)
    p.box(3, h, z, 4, h, z, Block.WickerBlock)
    p.cell(4, h + 1, z, Block.HayBale)
  }
  p.bed(-2, 1, 0, 0)
  p.treasure(0, 1, -1, [{ id: Block.HayBale, count: nests }, { id: Block.WickerBlock, count: 2 }])
})
