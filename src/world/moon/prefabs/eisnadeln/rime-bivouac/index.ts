import { Block } from '../../../../block-ids'
import { definePrefab } from '../../../../prefabs/island/prefab-design'
import type { LunarPrefab } from '../../lunar-prefab'
import { plain } from '../../siting'
import { belongings, signalMast } from './belongings'
import { coreSample, snowFigure, stores } from './doorstep'
import { capsule } from './capsule'
import { crevice } from './crevice'
import { igloo } from './igloo'
import { SPIKE } from './parachute'

const REACH = 7
const shelters = { Schneehaus: igloo, Landekapsel: capsule, Eisspalte: crevice }
const keepsakes = { Funkgerät: Block.MarconiSet, Klangschale: Block.ResonanceBowl, Kompass: Block.Binnacle, Gedeck: Block.PlaceSetting }
const doorsteps = { Vorräte: stores, Bohrkern: coreSample, Schneefigur: snowFigure }

const design = definePrefab({
  id: 'mond-reifbiwak', name: 'Biwak im Reif', family: 'moon-expedition', site: 'field', trimOffset: 0,
  profile: { width: REACH, length: REACH, height: 11, groundProbeReach: REACH, requiresAccess: true },
  lore: { stories: [
    'Auf der Pritsche liegt ein Zettel: „Falls jemand kommt: Der Ofen klemmt, zweimal treten. Das Kissen gehört Tamo.“',
    'Jorin Falk wartete hier elf Tage auf besseres Wetter. Dann fiel Jorin ein, dass es auf dem Mond kein Wetter gibt.',
    'Das Biwak steht auf keiner Karte der Wanderstern. Im Logbuch heißt es nur: „Gut geschlafen. Draußen hat es gesungen. Niemand hat nachgesehen.“',
  ] },
}, p => {
  shelters[p.appearance('Unterschlupf', ['Schneehaus', 'Landekapsel', 'Eisspalte'])](p)
  belongings(p, keepsakes[p.appearance('Zurückgelassen', ['Funkgerät', 'Klangschale', 'Kompass', 'Gedeck'])])
  doorsteps[p.appearance('Vor der Tür', ['Vorräte', 'Bohrkern', 'Schneefigur'])](p)
  signalMast(p)
  p.access(0, REACH)
})

export default {
  design, copies: 3, distinct: 'Unterschlupf', siting: plain(8, 14),
  pads: [{ halfWidth: REACH + 1, halfLength: REACH, blend: 5 }, { halfWidth: 5, halfLength: REACH, blend: 5, aside: SPIKE.x + 3 }],
} satisfies LunarPrefab
