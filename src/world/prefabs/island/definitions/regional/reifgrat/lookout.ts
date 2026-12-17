import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { lookout } from '../../../parts/regional/lookout'

export default defineRegionalSite({
  id: 'reifgrat-lookout', biome: 'reifgrat', name: 'Hangdeck der Wetterkundler', site: 'mountain',
  lore: { stories: [
    'Ihr Mantel hatte innen eine große Tasche. Die hatte ihre Mutter ausdrücklich für einen Laib genäht, nicht für ein Messgerät.',
  ] },
  profile: { width: 3, length: 3, height: 7, groundProbeReach: 5, maxGroundRelief: 12 },
  furnishing: Block.CeramicJug, roof: Block.BlueSlate,
}, lookout('Stube', 'Pult'))
