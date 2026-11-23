import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { reef } from '../../../parts/regional/waterfront'

export default defineRegionalSite({
  id: 'flutgarten-reef', biome: 'flutgarten', name: 'Riffgarten der drei Durchgänge', site: 'reef',
  profile: { width: 4, length: 4, height: 4, groundProbeReach: 6, waterBody: 'ocean' },
  furnishing: Block.FanCoral,
}, reef)
