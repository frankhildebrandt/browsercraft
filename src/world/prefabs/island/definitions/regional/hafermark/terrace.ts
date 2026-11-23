import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { terrace } from '../../../parts/regional/terrace'

export default defineRegionalSite({
  id: 'hafermark-terrace', biome: 'hafermark', name: 'Hafergarbenhof', site: 'field',
  profile: { width: 6, length: 6, height: 4, groundProbeReach: 8 },
  furnishing: Block.HayBale, roof: Block.ClayRoofTile,
}, terrace)
