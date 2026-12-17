import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { lookout } from '../../../parts/regional/lookout'

export default defineRegionalSite({
  id: 'tafelkrone-lookout', biome: 'tafelkrone', name: 'Zinnenwarte auf der Tafelkrone', site: 'mountain',
  lore: { stories: [
    'Die weggewehte Schüssel fanden wir erst im Herbst. Darin stand ein Büschel frisches Gras.',
  ] },
  profile: { width: 4, length: 3, height: 7, groundProbeReach: 6, maxGroundRelief: 12 },
  furnishing: Block.MemorialFinial, roof: Block.OchreTile,
}, lookout('Bogenfuß', 'Zinnen'))
