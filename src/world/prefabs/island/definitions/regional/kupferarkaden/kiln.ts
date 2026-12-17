import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { kiln } from '../../../parts/regional/kiln'

export default defineRegionalSite({
  id: 'kupferarkaden-kiln', biome: 'kupferarkaden', name: 'Kupferwerk am Grünen Tor', site: 'field',
  lore: { stories: [
    'Der Meister hat das krumme Stück zuletzt selbst poliert. Geradebiegen durfte es keiner.',
  ] },
  profile: { width: 5, length: 4, height: 5, groundProbeReach: 7 },
  residents: ['miner'], furnishing: Block.FreightCrate, roof: Block.CopperPanel,
}, kiln('Doppelgiebel', 'Windfang'))
