import { definePrefab } from '../../../../prefabs/island/prefab-design'
import type { LunarPrefab } from '../../lunar-prefab'
import { plain } from '../../siting'
import { altar, heart, heartStones } from './heart'
import { drifts, flippers, fluke } from './limbs'
import { lookout } from './lookout'
import { backbone, ribcage } from './ribcage'
import { jaws, skull } from './skull'
import { SNOUT, bones } from './skeleton'

const swing = { links: 1, rechts: -1 }
const wear = { wenige: .08, einige: .22, viele: .38 }
const gapes = { schmal: 3, weit: 5 }

const design = definePrefab({
  id: 'mond-sternwal', name: 'Das Gerippe des Sternwals', family: 'star-whale', site: 'field', trimOffset: 0, landmark: true,
  profile: { width: 16, length: SNOUT + 2, height: 18, groundProbeReach: 26, requiresAccess: true },
  lore: { stories: [
    'Ein Sternwal sank hier in den Sand, langsam, über drei Nächte. Die Stillen wärmten seine Stirn mit den Händen, bis das Lied verklungen war. Danach hängten sie ihm ihr eigenes Herz in die Brust, damit er nicht allein liegt.',
    'Jorin Falk vermaß das Gerippe dreimal und bekam drei verschiedene Längen. Im Feldbuch steht: „Er streckt sich nachts.“ Die Zeile ist nicht durchgestrichen. Der Klappstuhl steht noch auf der Stirn.',
    'Viele Jahre später rief ein anderer Wal. Die Stillen gingen ihm nach und ließen die Truhe unter dem Herzen unverschlossen. Das Herz schlägt seither alle elf Minuten. Niemand weiß, wer es aufzieht.',
  ] },
}, p => {
  const bone = bones[p.appearance('Gebein', ['Mondbein', 'Kalkspat', 'Grünspan'])]
  const sway = swing[p.appearance('Schwanz', ['links', 'rechts'])]
  const stone = heartStones[p.appearance('Herz', ['Seelenfeuer', 'Rubin', 'Leykristall'])]
  drifts(p, sway)
  ribcage(p, bone, sway, wear[p.appearance('Gebrochene Rippen', ['wenige', 'einige', 'viele'])])
  backbone(p, bone, stone.core, sway)
  flippers(p, bone)
  fluke(p, bone, sway)
  skull(p, bone, stone.core)
  jaws(p, bone, gapes[p.appearance('Maul', ['schmal', 'weit'])])
  lookout(p)
  altar(p, sway)
  heart(p, bone, stone, sway)
  p.access(0, SNOUT + 2)
})

export default {
  design, siting: plain(20, 14), turn: 1, pads: [{ halfWidth: 15, halfLength: 29, blend: 6, ahead: 1 }],
} satisfies LunarPrefab
