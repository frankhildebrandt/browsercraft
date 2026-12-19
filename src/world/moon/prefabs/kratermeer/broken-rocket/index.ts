import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { definePrefab } from '../../../../prefabs/island/prefab-design'
import type { LunarPrefab } from '../../lunar-prefab'
import { plain } from '../../siting'
import { approach } from '../../drawing/approach'
import { camp } from './camp'
import { cockpit, windows } from './cockpit'
import { engines, fins, lostBell } from './engine'
import { furrow, spoil } from './furrow'
import { hold, spilledCargo } from './hold'
import { hull, stairRow } from './hull'
import { bow, stern } from './plan'

const ENTRANCE = 12
const PAD = { halfWidth: 15, halfLength: 12, blend: 7 }
/** Level ground for the furrow, so that ledges in the relief do not turn it into a pit. */
const TRACK = { halfWidth: 9, halfLength: 12, blend: 5, aside: -22, ahead: 3 }

const design = definePrefab({
  id: 'mond-wanderstern-wrack', name: 'Wrack der Wanderstern', family: 'moon-wreck', site: 'field', trimOffset: 0,
  profile: { width: 30, length: ENTRANCE, height: 16, groundProbeReach: PAD.halfWidth, requiresAccess: true },
  lore: { stories: [
    'Ilva Sorn schrieb ins Logbuch: „Gelandet.“ Tamo Reck strich das Wort durch und schrieb „Angekommen“ darüber. Auf die Reihenfolge der Teile wollte sich niemand festlegen.',
    'Vier Wochen lang schliefen sie unter dem eigenen Frachtdeck. Den Liegestuhl stellten sie nach oben, weil dort die Aussicht besser war als die Laune.',
    'Im Cockpit leuchtet noch eine Anzeige. Sie meldet seit Jahren, dass die Tür offen steht.',
  ] },
}, p => {
  const livery = p.appearance('Anstrich', ['Ringe', 'Schachbrett', 'Streifen'])
  const cargo = p.appearance('Ladung', ['Saatgut', 'Bohrkerne', 'Proviant'])
  const lost = p.appearance('Verlorene Düsen', [1, 2])
  const shelter = p.appearance('Notlager', ['Zeltplane', 'Ockerplane', 'Rumpfbleche'])
  furrow(p)
  spoil(p)
  fins(p)
  for (const half of [stern, bow]) hull(p, half, livery)
  engines(p, 3 - lost)
  for (const [x, z] of [[-14, 10], [-23, -9]].slice(0, lost)) lostBell(p, x, z)
  windows(p)
  hold(p, cargo)
  cockpit(p)
  breach(p)
  spilledCargo(p, cargo)
  camp(p, shelter)
  approach(p, { from: ENTRANCE, level: 0, paving: Block.PaleScree, stairs: Block.StoneStairs, footing: Block.PaleScree })
})

/** The gap between the halves: two steps to the hold on the left and two to the cockpit on the right. */
function breach(p: PrefabBuilder) {
  p.box(-1, 1, -2, 2, 3, ENTRANCE - 1, Block.Air)
  for (const [x, y] of [[-1, 1], [-2, 2]]) stairRow(p, x, y, 0, -1)
  p.box(-3, 1, -2, -3, 2, 2, Block.PineDeckAthwart)
  for (const [x, y] of [[2, 1], [3, 2]]) stairRow(p, x, y, 1, 1)
}

export default { design, siting: plain(18, 14), pads: [PAD, TRACK] } satisfies LunarPrefab
