import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { terrace } from '../../../parts/regional/terrace'

export default defineRegionalSite({
  id: 'flutgarten-terrace', biome: 'flutgarten', name: 'Oberer Flutgarten mit Säulendach', site: 'shore',
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 7 },
  furnishing: Block.ClayPlanter, roof: Block.TideMosaic,
}, terrace)
