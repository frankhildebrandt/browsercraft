import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { reef } from '../../../parts/regional/waterfront'

export default defineRegionalSite({
  id: 'suedsee-reef', biome: 'suedsee', name: 'Riffhof der Muschelsammler', site: 'reef',
  profile: { width: 4, length: 3, height: 4, groundProbeReach: 6, waterBody: 'ocean' },
  furnishing: Block.FanCoral,
}, reef)
