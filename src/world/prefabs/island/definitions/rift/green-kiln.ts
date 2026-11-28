import { Block } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'

export default definePrefab({
  lore: { stories: [
    'Die Ofenmeisterin erkannte an der grünen Flamme eine verunreinigte Ladung. Sie ließ alles abkühlen. Aus der vermeintlich verdorbenen Glasur entstand das Grün, nach dem später jeder fragte.',
  ] },
  id: 'rift-green-kiln', name: 'Grünbrandöfen', site: 'field', family: 'rift-kilns', landmark: true,
  profile: { width: 6, length: 5, height: 7, groundProbeReach: 8 }, trimOffset: 1 }, p => {
  const count = p.appearance('Brennstellen', [2, 3])
  p.foundation(5, 4, Block.ScarRock)
  for (let i = 0; i < count; i++) {
    const x = (i - 1) * 4
    const height = 4 + Math.floor(p.roll(61, x) * 4)
    p.box(x - 1, 1, -2, x + 1, 2, 0, Block.SlagBrick)
    p.box(x, 3, -2, x, height, -2, Block.GlassScree)
    p.cell(x, height + 1, -2, Block.SulfurGlass)
    p.cell(x, 1, 0, Block.Furnace)
    p.cell(x, 2, 0, Block.ScorchedKeystone)
    p.cell(x, 1, 2, Block.FreightCrate)
  }
  p.cell(0, 1, 4, Block.Bench)
})
