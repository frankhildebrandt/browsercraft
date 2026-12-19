import { Block } from '../../../../block-ids'
import { definePrefab } from '../../../../prefabs/island/prefab-design'
import type { LunarPrefab } from '../../lunar-prefab'
import { plain } from '../../siting'
import { giantStones } from '../hand'
import { buriedHead } from './buried-head'
import { kneeling } from './kneeling'
import { openHand } from './open-hand'
import { vent } from './vent'

const postures = { kniend: kneeling, versunken: buriedHead, 'offene Hand': openHand }

const design = definePrefab({
  id: 'mond-gluthueter', name: 'Gluthüter', family: 'ember-keeper', site: 'field', trimOffset: 0,
  profile: { width: 13, length: 12, height: 15, groundProbeReach: 8, requiresAccess: true },
  lore: { stories: [
    'Die Gluthüter bewachen nichts. Sie haben nur kalte Hände.',
    'Jorin Falk hat die Handflächen gemessen: achtunddreißig Grad, an allen drei Figuren, zu jeder Stunde. Am Rand steht: „Wie bei jemandem, der gleich weiterarbeiten will.“',
    'Wer bei den Stillen um Verzeihung bat, setzte sich neben den anderen ans Feuer. Nach einer Weile war es wieder warm genug.',
  ] },
}, p => {
  vent(p)
  postures[p.appearance('Haltung', ['kniend', 'versunken', 'offene Hand'])](p, giantStones[p.appearance('Stein', ['Granit', 'Tuff', 'Bims'])])
  if (p.appearance('Besuch', ['niemand', 'ein Rastplatz']) === 'niemand') return
  p.cell(3, 1, 8, Block.WoodenSeat)
  p.cell(4, 1, 8, Block.RopeCoil)
})

export default {
  design, siting: plain(8, 8), pads: [{ halfWidth: 16, halfLength: 15, blend: 4 }], copies: 3, distinct: 'Haltung',
} satisfies LunarPrefab
