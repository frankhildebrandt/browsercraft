import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { arcade } from '../../../parts/regional/arcade'

export default defineRegionalSite({
  id: 'nordwerk-arcade', biome: 'nordwerk', name: 'Polarkai mit Vorratsstollen', site: 'shore',
  lore: { stories: [
    'Beim zweiten ausgefallenen Schlag legten sogar die Neuen ihre Schaufeln hin. Das Mittagessen war hier noch nie ausgefallen.',
  ] },
  profile: { width: 4, length: 3, height: 5, groundProbeReach: 6 },
  furnishing: Block.FreightCrate, roof: Block.StormCopper,
}, arcade('Vorratsgang'))
