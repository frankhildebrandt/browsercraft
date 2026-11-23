import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { reef } from '../../../parts/regional/waterfront'

export default defineRegionalSite({
  id: 'kelpkueste-reef', biome: 'kelpkueste', name: 'Bogengang im Tangwald', site: 'reef',
  profile: { width: 4, length: 4, height: 4, groundProbeReach: 6, waterBody: 'ocean' },
  furnishing: Block.RibbonKelp,
}, reef)
