import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { waterfront } from '../../../parts/regional/waterfront'

export default defineRegionalSite({
  id: 'frostfjord-waterfront', biome: 'frostfjord', name: 'Gletscherkai mit Bootsdach', site: 'shallows',
  profile: { width: 4, length: 4, height: 4, groundProbeReach: 7 },
  furnishing: Block.RopeCoil, roof: Block.BlueSlate,
}, waterfront)
