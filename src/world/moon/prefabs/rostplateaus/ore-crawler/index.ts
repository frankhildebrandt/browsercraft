import { Block as B } from '../../../../block-ids'
import { definePrefab } from '../../../../prefabs/island/prefab-design'
import type { LunarPrefab } from '../../lunar-prefab'
import { overlook } from '../../siting'
import { boom, cuttingHead, cuttingHeads, gantry } from './boom'
import { cab, controls } from './cab'
import { funnels } from './funnels'
import { lowerHull, tailGate, upperDeck } from './hull'
import { BOW, DECK, ROOF, paints } from './plan'
import { engineRoom, oreHold, quarters } from './rooms'
import { TiltedBuilder } from './tilted-builder'
import { tornTrack, tracks } from './tracks'

const ores = { Kupfererz: B.CopperOre, Eisenerz: B.IronOre, Titanerz: B.TitaniumOre }
const tears = { heil: 0, 'links gerissen': 1, 'rechts gerissen': -1 }

const design = definePrefab({
  id: 'mond-erzkriecher', name: 'Erzkriecher', family: 'ore-crawler', site: 'field', trimOffset: 0,
  profile: { width: DECK + 2, length: BOW, height: ROOF + 13, groundProbeReach: 15, requiresAccess: true },
  lore: { stories: [
    'Der Erzkriecher fuhr elf Wochen ohne Panne. Am achtzigsten Tag zeigte die Karte noch zweihundert Meter Plateau. Die Karte war von Jorin Falk.',
    'Im Maschinenraum brennt die Kesselfeuerung weiter, weil niemand wagte, das Gewicht der Kohle zu verlagern. Tamo Reck hat das ausgerechnet und danach sehr langsam den Raum verlassen.',
    'Ilva Sorn gab den Kriecher erst auf, als der Kaffee in der Tasse schräg stand. Im Logbuch steht: „Aussicht vom Ausleger hervorragend. Nicht springen.“',
  ] },
}, p => {
  const tilted = new TiltedBuilder(p)
  const paint = paints[p.appearance('Anstrich', ['Ockergelb', 'Weiß', 'Petrol'])]
  const tear = tears[p.appearance('Kette', ['heil', 'links gerissen', 'rechts gerissen'])]
  tracks(tilted)
  if (tear) tornTrack(tilted, p, tear)
  lowerHull(tilted, p, paint)
  upperDeck(tilted, p, paint)
  boom(tilted, paint)
  gantry(p, paint)
  cuttingHead(p, cuttingHeads[p.appearance('Werkzeug', ['Schaufelrad', 'Fräswalze'])], paint)
  engineRoom(tilted)
  oreHold(tilted, p, ores[p.appearance('Fracht', ['Kupfererz', 'Eisenerz', 'Titanerz'])])
  quarters(tilted)
  cab(tilted, paint)
  controls(tilted)
  funnels(tilted, paint)
  tailGate(p)
})

export default {
  design, siting: overlook(14, 9), pads: [{ halfWidth: 11, halfLength: 15, blend: 5 }],
} satisfies LunarPrefab
