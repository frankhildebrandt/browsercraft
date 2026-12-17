import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { lookout } from '../../../parts/regional/lookout'

export default defineRegionalSite({
  id: 'zedernhochland-lookout', biome: 'zedernhochland', name: 'Harzpfad-Warte', site: 'forest',
  lore: { stories: [
    'Der Span duftete noch frisch, obwohl die Truhe viele Tage im Bauch eines Schiffs gelegen hatte. Deshalb gab der Junge die Suche nicht auf.',
  ] },
  profile: { width: 3, length: 3, height: 6, groundProbeReach: 5 },
  furnishing: Block.FreightCrate, roof: Block.CedarBoards,
}, lookout('Stube', 'Giebel'))
