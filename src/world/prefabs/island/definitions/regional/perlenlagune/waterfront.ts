import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { waterfront } from '../../../parts/regional/waterfront'

export default defineRegionalSite({
  id: 'perlenlagune-waterfront', biome: 'perlenlagune', name: 'Perlfischerhaus mit Ausguck', site: 'shallows',
  lore: { stories: [
    'Im Kästchen lag auch eine winzige Milchzahnhälfte. Als der Rat sie zurückgeben wollte, sagte Ada, die gehöre ihrer Schwester.',
  ] },
  profile: { width: 4, length: 4, height: 4, groundProbeReach: 7, waterBody: 'ocean' },
  furnishing: Block.RopeCoil, roof: Block.CoralCeramic,
}, waterfront('Walm', 'Hochsitz'))
