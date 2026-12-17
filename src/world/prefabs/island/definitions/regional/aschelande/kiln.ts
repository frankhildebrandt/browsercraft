import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { kiln } from '../../../parts/regional/kiln'

export default defineRegionalSite({
  id: 'aschelande-kiln', biome: 'aschelande', name: 'Aschenziegelei mit Windfang', site: 'field',
  lore: { stories: [
    'Keiner nahm die erste Blüte mit heim. Wir warteten, bis ihre Kapsel trocken war und beim Schütteln klang.',
  ] },
  profile: { width: 5, length: 4, height: 5, groundProbeReach: 7 },
  residents: ['potter'], furnishing: Block.CeramicJug, roof: Block.TuffBricks,
}, kiln('Pult', 'Windfang'))
