import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { span } from '../../../parts/regional/span'

export default defineRegionalSite({
  id: 'wurzelwildnis-span', biome: 'wurzelwildnis', name: 'Wurzelwildnis-Kronendach', site: 'forest',
  lore: { stories: [
    'Meine Schwester nimmt die neue Treppe. Ich gehe mit der Alten die Wurzeln hinunter. Unten warten wir aufeinander.',
  ] },
  profile: { width: 4, length: 8, height: 5, groundProbeReach: 10 },
  furnishing: Block.ClayPlanter, roof: Block.RedwoodBoards,
}, span('Laubengang'))
