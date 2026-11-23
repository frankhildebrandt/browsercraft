import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { lookout } from '../../../parts/regional/landmarks'

export default defineRegionalSite({
  id: 'reifgrat-lookout', biome: 'reifgrat', name: 'Hangdeck der Wetterkundler', site: 'mountain',
  profile: { width: 3, length: 3, height: 7, groundProbeReach: 5, maxGroundRelief: 12 },
  furnishing: Block.CeramicJug, roof: Block.BlueSlate,
}, lookout)
