import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { reef } from '../../../parts/regional/waterfront'

export default defineRegionalSite({
  id: 'mangroven-reef', biome: 'mangroven', name: 'Versunkene Gezeitenschwelle', site: 'reef',
  profile: { width: 3, length: 3, height: 4, groundProbeReach: 5, waterBody: 'ocean' },
  furnishing: Block.Eelgrass,
}, reef)
