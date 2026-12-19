import { Block } from '../../../../block-ids'
import { definePrefab } from '../../../../prefabs/island/prefab-design'
import type { LunarPrefab } from '../../lunar-prefab'
import { approach } from '../../drawing/approach'
import { chamber } from './chamber'
import { descent } from './descent'
import { GRADE, RIM, RISE, SHOULDER, masonry } from './plan'
import { receiver } from './receiver'
import { CROWN, ribs } from './ribs'
import { impactCrater } from './siting'
import { aisle, falksSeat, gateposts, terraces } from './terraces'

const design = definePrefab({
  id: 'mond-ohr-der-stille', name: 'Das Ohr der Stille', family: 'moon-landmark', site: 'field', trimOffset: 0, landmark: true,
  profile: { width: Math.ceil(RIM), length: Math.ceil(RIM), height: CROWN, groundProbeReach: Math.ceil(RIM), requiresAccess: true },
  lore: { stories: [
    'Die Stillen hatten keine Stimmen, aber sie wollten wissen, ob andere welche haben. Also bauten sie dem Mond ein Ohr und setzten sich hinein.',
    'Jorin Falk stellte das Messgerät in die Mitte und ging oben am Rand frühstücken. Auf dem Streifen war danach jeder Bissen verzeichnet, auch der Zwieback von Tamo Reck, drei Krater weiter.',
    'Unter der Bühne liegen drei Klangschalen. Schlägt man sie an, zittert hoch oben der Stein. Wohin der Ton danach geht, hat die Wanderstern nie herausgefunden. Die Antwort ist noch unterwegs.',
  ] },
}, p => {
  const stone = masonry[p.appearance('Mauerwerk', ['Basalt', 'Schiefer', 'Kryptenstein'])]
  const broken = p.appearance('Gebrochene Rippe', ['Keine', 'Keine', 'Keine', 'Links', 'Rechts'])
  const shape = p.appearance('Empfänger', ['Tropfen', 'Linse', 'Spindel'])
  const resonator = p.appearance('Resonator', ['Stimmgabel', 'Orgelpfeifen', 'Schwebestein'])
  terraces(p, stone)
  aisle(p, stone)
  receiver(p, shape, broken)
  ribs(p, broken)
  gateposts(p)
  falksSeat(p)
  chamber(p, stone, resonator)
  descent(p, stone)
  approach(p, { from: Math.ceil(RIM), level: RISE, paving: Block.MarbleTiles, stairs: Block.MarbleStairs, footing: stone })
})

export default {
  design, siting: impactCrater, pads: [{ halfWidth: GRADE, halfLength: GRADE, blend: SHOULDER - GRADE }],
} satisfies LunarPrefab
