import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { waterfront } from '../../../parts/regional/waterfront'

export default defineRegionalSite({
  id: 'sumpf-waterfront', biome: 'sumpf', name: 'Riedwacht', site: 'shallows',
  lore: { stories: [
    'Die Spielglocke hängt etwas tiefer. Daran hört man gleich, ob bloß ein Kind den Nachmittag einläutet.',
  ] },
  profile: { width: 4, length: 5, height: 4, groundProbeReach: 8 },
  furnishing: Block.RopeCoil, roof: Block.WoodPaneling,
}, waterfront('Giebel', 'Hochsitz'))
