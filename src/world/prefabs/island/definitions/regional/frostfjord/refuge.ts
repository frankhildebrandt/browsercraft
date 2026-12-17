import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { refuge } from '../../../parts/regional/shelter'

export default defineRegionalSite({
  id: 'frostfjord-refuge', biome: 'frostfjord', name: 'Fjordküche im Windschatten', site: 'shore',
  lore: { stories: [
    'Das Fett auf dem Umschlag stammt vom Bratfisch. Der Fährmann trug den Brief unter der Schürze, während er auf tragfähiges Eis wartete.',
  ] },
  profile: { width: 4, length: 3, height: 5, groundProbeReach: 6 },
  residents: ['villager'], furnishing: Block.DiningTable, roof: Block.SlateAshlar,
}, refuge('Walm', 'Backofen'))
