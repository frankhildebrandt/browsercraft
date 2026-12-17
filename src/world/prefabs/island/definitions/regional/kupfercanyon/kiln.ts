import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { kiln } from '../../../parts/regional/kiln'

export default defineRegionalSite({
  id: 'kupfercanyon-kiln', biome: 'kupfercanyon', name: 'Verlassene Kupferschmelze', site: 'field',
  lore: { stories: [
    'Die Kinder malten das Grün mit einem Blattstiel auf. Nur an jenem Morgen hatte keines Zeit, die Farbe trocknen zu lassen.',
  ] },
  profile: { width: 5, length: 4, height: 5, groundProbeReach: 7 },
  furnishing: Block.FreightCrate, roof: Block.CopperPanel,
}, kiln('Pult', 'Gerüst'))
