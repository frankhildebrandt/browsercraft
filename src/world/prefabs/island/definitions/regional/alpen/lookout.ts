import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { lookout } from '../../../parts/regional/lookout'

export default defineRegionalSite({
  id: 'alpen-lookout', biome: 'alpen', name: 'Steinbockwarte', site: 'mountain',
  lore: { stories: [
    'Die Kerbe im Pfosten stammt von Lenis Seil. Wenn Schnee darin liegt, ist sie tiefer als mein Zeigefinger.',
  ] },
  profile: { width: 3, length: 4, height: 7, groundProbeReach: 5, maxGroundRelief: 12 },
  furnishing: Block.StonePlanter, roof: Block.SnowyGranite,
}, lookout('Streben', 'Giebel'))
