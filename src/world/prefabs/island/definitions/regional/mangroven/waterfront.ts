import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { waterfront } from '../../../parts/regional/waterfront'

export default defineRegionalSite({
  id: 'mangroven-waterfront', biome: 'mangroven', name: 'Wurzelkanal-Landungsplatz', site: 'shallows',
  lore: { stories: [
    'Die Fahrgäste waren längst ausgestiegen, als der Lotse den richtigen Ruf endlich aussprechen konnte. Das Kind bekam seinen Lohn.',
  ] },
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 8 },
  furnishing: Block.RopeCoil, roof: Block.MangroveBoards,
}, waterfront('Giebel', 'Bootshaus'))
