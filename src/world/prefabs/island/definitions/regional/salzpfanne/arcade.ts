import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { arcade } from '../../../parts/regional/arcade'

export default defineRegionalSite({
  id: 'salzpfanne-arcade', biome: 'salzpfanne', name: 'Weißes Tor am Salzweg', site: 'shore',
  lore: { stories: [
    'Am Morgen der Hochzeit knirschte der Boden unter jedem Schritt. Für ein paar Stunden glaubte das ganze Dorf an Schnee.',
  ] },
  profile: { width: 4, length: 3, height: 4, groundProbeReach: 6 },
  furnishing: Block.FreightCrate, roof: Block.SandstoneAshlar,
}, arcade('Salzlager'))
