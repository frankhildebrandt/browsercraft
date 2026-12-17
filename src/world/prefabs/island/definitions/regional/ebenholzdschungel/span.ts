import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { span } from '../../../parts/regional/span'

export default defineRegionalSite({
  id: 'ebenholzdschungel-span', biome: 'ebenholzdschungel', name: 'Ebenholzbrücke am Wipfel', site: 'forest',
  lore: { stories: [
    'Der Bogen der Geige besteht aus einem anderen Holz. Den Geigenboden erkennst du an dem Astloch neben dem Steg.',
  ] },
  profile: { width: 4, length: 7, height: 4, groundProbeReach: 9 },
  furnishing: Block.FreightCrate, roof: Block.EbonyBoards,
}, span('Hängewerk'))
