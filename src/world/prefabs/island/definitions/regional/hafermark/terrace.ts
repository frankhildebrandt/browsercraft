import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { terrace } from '../../../parts/regional/terrace'

export default defineRegionalSite({
  id: 'hafermark-terrace', biome: 'hafermark', name: 'Hafergarbenhof', site: 'field',
  lore: { stories: [
    'Aus meinem Säckchen wuchsen nur sieben Halme. Ich weiß die Zahl noch, weil ich ihnen Namen gab.',
  ] },
  profile: { width: 6, length: 6, height: 4, groundProbeReach: 8 },
  furnishing: Block.HayBale, roof: Block.ClayRoofTile,
}, terrace('Giebel', 'Garben'))
