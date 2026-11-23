import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { terrace } from '../../../parts/regional/terrace'

export default defineRegionalSite({
  id: 'birkenhain-terrace', biome: 'birkenhain', name: 'Weißholz-Trockenhof', site: 'field',
  profile: { width: 4, length: 5, height: 4, groundProbeReach: 6 },
  furnishing: Block.HayBale, roof: Block.BirchBoards,
}, terrace)
