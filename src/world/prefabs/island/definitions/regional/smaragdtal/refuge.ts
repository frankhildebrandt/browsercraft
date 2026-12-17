import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { refuge } from '../../../parts/regional/shelter'

export default defineRegionalSite({
  id: 'smaragdtal-refuge', biome: 'smaragdtal', name: 'Talhaus der Steinsucher', site: 'forest',
  lore: { stories: [
    'Die Kartoffeln rochen schon nach Keller. Als die Kinder die Nase rümpften, zeigte sie ihnen die kleinen grünen Triebe.',
  ] },
  profile: { width: 4, length: 4, height: 4, groundProbeReach: 6 },
  residents: ['villager'], furnishing: Block.FreightCrate, roof: Block.SlateAshlar,
}, refuge('Pult', 'Fensterbank'))
