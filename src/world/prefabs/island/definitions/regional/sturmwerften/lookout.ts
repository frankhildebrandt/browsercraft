import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { lookout } from '../../../parts/regional/lookout'

export default defineRegionalSite({
  id: 'sturmwerften-lookout', biome: 'sturmwerften', name: 'Ankerwacht bei schwerer See', site: 'shore',
  lore: { stories: [
    'Sie hatte das Holz selbst gebogen. Beim Knacken, sagte sie, spürte sie es noch einmal in beiden Händen.',
  ] },
  profile: { width: 3, length: 3, height: 6, groundProbeReach: 5 },
  furnishing: Block.FreightCrate, roof: Block.BlueSlate,
}, lookout('Stube', 'Signalbaum'))
