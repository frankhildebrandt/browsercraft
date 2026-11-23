import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { terrace } from '../../../parts/regional/terrace'

export default defineRegionalSite({
  id: 'temperate-terrace', biome: 'temperate', name: 'Birnweghof', site: 'field',
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 7 },
  furnishing: Block.HayBale, roof: Block.ClayRoofTile,
}, terrace)
