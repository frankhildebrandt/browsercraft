import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { waterfront } from '../../../parts/regional/waterfront'

export default defineRegionalSite({
  id: 'leuchtmoor-waterfront', biome: 'leuchtmoor', name: 'Moorspur über den Flachwassern', site: 'shallows',
  lore: { stories: [
    'Sie hatte am Laternenbügel einen langen Wollfaden befestigt. Ohne den hätte sie am Ende ihren Freund und die Laterne heimholen müssen.',
  ] },
  profile: { width: 4, length: 5, height: 4, groundProbeReach: 8 },
  furnishing: Block.GlowMoss, roof: Block.MangroveBoards,
}, waterfront('Walm', 'Lichtpfad'))
