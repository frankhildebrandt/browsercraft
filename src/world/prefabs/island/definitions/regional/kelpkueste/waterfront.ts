import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { waterfront } from '../../../parts/regional/waterfront'

export default defineRegionalSite({
  id: 'kelpkueste-waterfront', biome: 'kelpkueste', name: 'Küstenpfahlwacht der Taucher', site: 'shallows',
  profile: { width: 4, length: 4, height: 4, groundProbeReach: 7, waterBody: 'ocean' },
  furnishing: Block.RopeCoil, roof: Block.BlueSlate,
}, waterfront)
