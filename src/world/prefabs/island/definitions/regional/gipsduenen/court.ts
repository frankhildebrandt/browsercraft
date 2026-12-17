import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { court } from '../../../parts/regional/court'

export default defineRegionalSite({
  id: 'gipsduenen-court', biome: 'gipsduenen', name: 'Gipshof der Wanderdünen', site: 'field',
  lore: { stories: [
    'Der Kessel hat genau die Note, auf der das Lied innehält. Sie hat es mir vorgemacht, mit dem hölzernen Kochlöffel.',
  ] },
  profile: { width: 4, length: 3, height: 4, groundProbeReach: 6 },
  furnishing: Block.MemorialFinial,
}, court('Pfeiler', 'Umgang'))
