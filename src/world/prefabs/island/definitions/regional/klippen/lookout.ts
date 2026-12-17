import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { lookout } from '../../../parts/regional/lookout'

export default defineRegionalSite({
  id: 'klippen-lookout', biome: 'klippen', name: 'Klippenwacht an der Brandung', site: 'shore',
  lore: { stories: [
    'Sie stellte die Tafel auf einen Fischkorb. Der Schiffer blieb davor stehen, als müsste er das eine Wort erst wieder lesen lernen.',
  ] },
  profile: { width: 3, length: 3, height: 6, groundProbeReach: 5 },
  furnishing: Block.RopeCoil, roof: Block.BlueSlate,
}, lookout('Streben', 'Signalbaum'))
