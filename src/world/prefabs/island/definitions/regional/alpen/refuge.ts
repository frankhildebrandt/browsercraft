import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { refuge } from '../../../parts/regional/shelter'

export default defineRegionalSite({
  id: 'alpen-refuge', biome: 'alpen', name: 'Lärchenjochhütte', site: 'mountain',
  lore: { stories: [
    'Den Hirten hörte man nie wieder singen. Aber jedes Jahr kam ein Laib Käse mit einem aufgedrückten Notenschlüssel.',
  ] },
  profile: { width: 5, length: 4, height: 5, groundProbeReach: 7, maxGroundRelief: 12 },
  residents: ['villager'], furnishing: Block.FreightCrate, roof: Block.SlateAshlar,
}, refuge('Giebel', 'Laube'))
