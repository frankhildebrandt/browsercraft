import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { court } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'vulkan-court', biome: 'vulkan', name: 'Obsidianhof am Ascheweg', site: 'field',
  lore: { stories: [
    'Der Schlüssel meiner Mutter war klein und krumm. Sie wartete bis zuletzt, ehe sie ihn losließ.',
  ] },
  profile: { width: 4, length: 3, height: 5, groundProbeReach: 6 },
  furnishing: Block.MemorialFinial,
}, court('Stufentor', 'Allee'))
