import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { lookout } from '../../../parts/regional/landmarks'

export default defineRegionalSite({
  id: 'koenigsgipfel-lookout', biome: 'koenigsgipfel', name: 'Königswarte mit Rundbalkon', site: 'mountain',
  profile: { width: 4, length: 3, height: 8, groundProbeReach: 6, maxGroundRelief: 12 },
  furnishing: Block.MemorialFinial, roof: Block.SlateAshlar,
}, lookout)
