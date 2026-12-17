import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { terrace } from '../../../parts/regional/terrace'

export default defineRegionalSite({
  id: 'nebelterrassen-terrace', biome: 'nebelterrassen', name: 'Nebelhänge mit Treppengarten', site: 'forest',
  lore: { stories: [
    'Mein Onkel erkannte die Hand an einer alten Brandnarbe. Er sagte nichts, bis der letzte Stein saß.',
  ] },
  profile: { width: 6, length: 6, height: 5, groundProbeReach: 8 },
  furnishing: Block.StonePlanter, roof: Block.GreenCeramic,
}, terrace('Doppelgiebel', 'Laubengang'))
