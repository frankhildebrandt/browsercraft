import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { refuge } from '../../../parts/regional/shelter'

export default defineRegionalSite({
  id: 'reifgrat-refuge', biome: 'reifgrat', name: 'Schneepasshütte am Reifgrat', site: 'mountain',
  lore: { stories: [
    'Am geschnitzten Laib sieht man sogar die Stelle, wo ihre Finger die Kruste eingedrückt hatten.',
  ] },
  profile: { width: 4, length: 4, height: 5, groundProbeReach: 6, maxGroundRelief: 12 },
  residents: ['villager'], furnishing: Block.FreightCrate, roof: Block.BlueSlate,
}, refuge('Giebel', 'Backofen'))
