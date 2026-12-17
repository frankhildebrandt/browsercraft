import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { court } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'kreidebruch-court', biome: 'kreidebruch', name: 'Weißes Tor über dem Kreidebruch', site: 'mountain',
  lore: { stories: [
    'Nach dem Unfall bekam die erste gezeichnete Tür einen Klopfer. Der Wächter fand, an einer Tür müsse man um Hilfe klopfen können.',
  ] },
  profile: { width: 4, length: 4, height: 5, groundProbeReach: 6, maxGroundRelief: 12 },
  furnishing: Block.ThronePlinth,
}, court('Stufentor', 'Umgang'))
