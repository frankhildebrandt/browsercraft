import { definePrefab } from '../../../../prefabs/island/prefab-design'
import type { LunarPrefab } from '../../lunar-prefab'
import { avenue, felled } from '../avenue'
import { clearing } from '../clearing'
import { grown } from '../minerals'
import { HOUSE, PAD } from './plan'
import { bedroom, doorSteps, floors, front, loftStair, study } from './rooms'
import { bands, bathHalf, crusts, fissure, houseHalf } from './shell'
import { bathSteps, yard } from './yard'

const approach = { x: HOUSE.x, half: 4, from: PAD.halfLength, to: PAD.halfLength + 24 }

const design = definePrefab({
  id: 'mond-geodenhaus', name: 'Haus in der Geode', family: 'moon-geode', site: 'field', trimOffset: 0,
  profile: { width: PAD.halfWidth, length: PAD.halfLength, height: HOUSE.y + HOUSE.radius + 1, groundProbeReach: 16, requiresAccess: true },
  lore: { stories: [
    'Jorin Falk wollte nur eine Probe nehmen. Ein Schlag mit dem Hammer, dann lag die Kugel in zwei Hälften da. Im Protokoll steht unter „Schaden“: keiner. Unter „Unterkunft“: ja.',
    'Die kleinere Hälfte hielt das Wasser von allein. Drei Wochen lang meldete Jorin Falk der Station eine „thermische Messreihe“. Dann fand Nele Ambros die Handtücher.',
    'Neun Steine stehen im Regal, jeder mit einem Zettel. Auf dem letzten steht: „Schwefel. Riecht. Bleibt trotzdem.“',
  ] },
}, p => {
  const { name, mineral } = grown(p), lining = { ...mineral, band: bands[name] }
  const crust = crusts[p.appearance('Kruste', ['Granit', 'Basalt', 'Bimsstein'])]
  houseHalf(p, lining, crust)
  fissure(p, lining)
  floors(p)
  front(p)
  doorSteps(p)
  study(p)
  loftStair(p)
  bedroom(p)
  bathHalf(p, lining, crust)
  bathSteps(p)
  yard(p, lining)
  avenue(p, approach)
})

export default { design, siting: clearing(22), pads: [PAD, felled(approach)] } satisfies LunarPrefab
