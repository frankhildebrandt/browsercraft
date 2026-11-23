import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { reef } from '../../../parts/regional/waterfront'

export default defineRegionalSite({
  id: 'leuchtmoor-reef', biome: 'leuchtmoor', name: 'Versunkene Schilfhalle', site: 'reef',
  profile: { width: 3, length: 3, height: 4, groundProbeReach: 5 },
  furnishing: Block.Lanternweed,
}, reef)
