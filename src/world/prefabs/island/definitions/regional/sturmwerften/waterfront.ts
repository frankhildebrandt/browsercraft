import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { waterfront } from '../../../parts/regional/waterfront'

export default defineRegionalSite({
  id: 'sturmwerften-waterfront', biome: 'sturmwerften', name: 'Sturmwerft am Außenpier', site: 'shallows',
  lore: { stories: [
    'Die Stelle fühlt sich außen ganz glatt an. Die scharfen Fasern liegen innen, wo das Wasser nie hinkam.',
  ] },
  profile: { width: 5, length: 5, height: 5, groundProbeReach: 8, waterBody: 'ocean' },
  furnishing: Block.RopeCoil, roof: Block.StormCopper,
}, waterfront('Doppelgiebel', 'Kran'))
