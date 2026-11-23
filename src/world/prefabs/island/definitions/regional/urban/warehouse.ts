import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { warehouse } from '../../../parts/regional/warehouse'

export default defineRegionalSite({
  id: 'urban-warehouse', biome: 'urban', name: 'Güterhof am Stadtrand', site: 'field',
  profile: { width: 7, length: 6, height: 6, groundProbeReach: 10 },
  furnishing: Block.FreightCrate, roof: Block.TinPlate,
}, warehouse)
