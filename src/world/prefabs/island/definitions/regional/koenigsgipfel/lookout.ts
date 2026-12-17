import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { lookout } from '../../../parts/regional/lookout'

export default defineRegionalSite({
  id: 'koenigsgipfel-lookout', biome: 'koenigsgipfel', name: 'Königswarte mit Rundbalkon', site: 'mountain',
  lore: { stories: [
    'Meine Mutter hat das Gipfelbuch geflickt. Bei der Seite mit dem Kratzer durfte sie nicht einmal die Ecken glätten.',
  ] },
  profile: { width: 4, length: 3, height: 8, groundProbeReach: 6, maxGroundRelief: 12 },
  furnishing: Block.MemorialFinial, roof: Block.SlateAshlar,
}, lookout('Bogenfuß', 'Baldachin'))
