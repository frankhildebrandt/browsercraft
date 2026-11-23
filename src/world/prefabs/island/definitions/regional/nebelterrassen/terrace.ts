import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { terrace } from '../../../parts/regional/terrace'

export default defineRegionalSite({
  id: 'nebelterrassen-terrace', biome: 'nebelterrassen', name: 'Nebelhänge mit Treppengarten', site: 'forest',
  profile: { width: 6, length: 6, height: 5, groundProbeReach: 8 },
  furnishing: Block.StonePlanter, roof: Block.GreenCeramic,
}, terrace)
