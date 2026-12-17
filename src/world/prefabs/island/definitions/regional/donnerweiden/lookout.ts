import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { lookout } from '../../../parts/regional/lookout'

export default defineRegionalSite({
  id: 'donnerweiden-lookout', biome: 'donnerweiden', name: 'Sturmwarte der Donnerweiden', site: 'field',
  lore: { stories: [
    'Oben lagen noch die Würfel vom Wachdienst. Einer steckte sie ein. Alles andere, was ihm gehörte, schwamm unten vorbei.',
  ] },
  profile: { width: 4, length: 3, height: 7, groundProbeReach: 6 },
  furnishing: Block.CobaltVane, roof: Block.StormCopper,
}, lookout('Bogenfuß', 'Signalbaum'))
