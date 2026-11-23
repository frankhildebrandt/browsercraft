import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { terrace } from '../../../parts/regional/terrace'

export default defineRegionalSite({
  id: 'steppe-terrace', biome: 'steppe', name: 'Lehmhof der Grasmark', site: 'field',
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 7 },
  furnishing: Block.ClayPlanter, roof: Block.OchreTile,
}, terrace)
