import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { terrace } from '../../../parts/regional/terrace'

export default defineRegionalSite({
  id: 'nebelwald-terrace', biome: 'nebelwald', name: 'Tauhof im Nebelwald', site: 'forest',
  lore: { stories: [
    'Das Kind pfiff seinen Namen so leise, dass wir alle näher rückten. Das blieb auch später so, wenn es zu Hause etwas erzählen wollte.',
  ] },
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 7 },
  furnishing: Block.StonePlanter, roof: Block.CedarBoards,
}, terrace('Tonne', 'Quellbecken'))
