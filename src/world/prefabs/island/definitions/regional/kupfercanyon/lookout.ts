import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { lookout } from '../../../parts/regional/lookout'

export default defineRegionalSite({
  id: 'kupfercanyon-lookout', biome: 'kupfercanyon', name: 'Kupferspur-Aussicht', site: 'mountain',
  lore: { stories: [
    'Im Tagebuch des Fördermanns steht bei dem Unfall nur das Gewicht des leeren Korbs. Den Rest kennt hier jedes Kind.',
  ] },
  profile: { width: 4, length: 3, height: 7, groundProbeReach: 6, maxGroundRelief: 12 },
  furnishing: Block.FreightCrate, roof: Block.OxidizedCopper,
}, lookout('Streben', 'Pult'))
