import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { camp } from '../../../parts/regional/camp'

export default defineRegionalSite({
  id: 'grauweite-camp', biome: 'grauweite', name: 'Kalkstaub-Karawanenlager', site: 'field',
  lore: { stories: [
    'Wir stritten noch beim Frühstück über die Schale. Einer bot zwei Maultiere für einen Fisch aus demselben Acker.',
  ] },
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 7 },
  furnishing: Block.CeramicJug,
}, camp('Packlager'))
