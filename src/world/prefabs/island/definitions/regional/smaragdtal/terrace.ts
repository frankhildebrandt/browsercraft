import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { terrace } from '../../../parts/regional/terrace'

export default defineRegionalSite({
  id: 'smaragdtal-terrace', biome: 'smaragdtal', name: 'Smaragdterrassen der Quellfinder', site: 'mountain',
  lore: { stories: [
    'Der Händler wollte wissen, welche Knolle von seinem Sack abstammte. Die Tante zeigte lachend auf den ganzen Hang.',
  ] },
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 7, maxGroundRelief: 12 },
  furnishing: Block.StonePlanter, roof: Block.GreenCeramic,
}, terrace('Pult', 'Quellbecken'))
