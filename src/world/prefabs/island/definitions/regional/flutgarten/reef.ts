import { Block } from '../../../../../block-ids'
import { defineRegionalSite } from '../../../parts/regional/design'
import { reef } from '../../../parts/regional/reef'

export default defineRegionalSite({
  id: 'flutgarten-reef', biome: 'flutgarten', name: 'Riffgarten der drei Durchgänge', site: 'reef',
  lore: { stories: [
    'Wir hatten die jungen Triebe mit Schalen beschwert. Nach dem Wasser lagen die Schalen noch da. Die Triebe waren fort.',
  ] },
  profile: { width: 4, length: 4, height: 4, groundProbeReach: 6, waterBody: 'ocean' },
  furnishing: Block.FanCoral,
}, reef('Dreitor'))
