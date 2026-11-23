import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { reef } from '../../../parts/regional/waterfront'

export default defineRegionalSite({
  id: 'perlenlagune-reef', biome: 'perlenlagune', name: 'Versunkener Hof der Perlfischer', site: 'reef',
  profile: { width: 4, length: 4, height: 4, groundProbeReach: 6, waterBody: 'ocean' },
  furnishing: Block.Starwort,
}, reef)
