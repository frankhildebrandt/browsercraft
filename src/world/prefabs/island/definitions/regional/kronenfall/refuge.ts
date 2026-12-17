import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { refuge } from '../../../parts/regional/shelter'

export default defineRegionalSite({
  id: 'kronenfall-refuge', biome: 'kronenfall', name: 'Speicherhaus der alten Krone', site: 'shore',
  lore: { stories: [
    'Meine erste Scheibe hatte ein Loch in Form eines Schlüssels. Ich aß drum herum, bis nur noch der Rand übrig war.',
  ] },
  profile: { width: 4, length: 4, height: 5, groundProbeReach: 6 },
  residents: ['villager'], furnishing: Block.FreightCrate, roof: Block.SlateAshlar,
}, refuge('Doppelgiebel', 'Ladebalken'))
