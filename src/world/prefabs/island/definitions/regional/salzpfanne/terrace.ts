import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { terrace } from '../../../parts/regional/terrace'

export default defineRegionalSite({
  id: 'salzpfanne-terrace', biome: 'salzpfanne', name: 'Salzsiederhof mit Trockenbeeten', site: 'field',
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 7 },
  furnishing: Block.CeramicJug, roof: Block.IvoryTile,
}, terrace)
