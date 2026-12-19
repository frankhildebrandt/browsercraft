import { Block } from '../../../../block-ids'
import { definePrefab } from '../../../../prefabs/island/prefab-design'
import type { LunarPrefab } from '../../lunar-prefab'
import { giantStones } from '../hand'
import { descent, heatPipe } from './descent'
import { embers, gallery, hoard, hollow, tablet } from './gallery'
import { grip } from './grip'
import { DECK, forgeCleft, galleryFloor, WRIST } from './plan'
import { channels, frozenPour, platform } from './platform'
import { anvil, crucible, greatHammer, quench, workpieces } from './smithy'
import { hatches } from './way-out'

const melts = { Glut: Block.Emberstone, Schwefel: Block.SulfurGlass, Seelenfeuer: Block.FrostBeacon }

const design = definePrefab({
  id: 'mond-risschmiede', name: 'Die Schmiede über dem Riss', family: 'rift-forge', site: 'mountain', trimOffset: 0,
  landmark: true,
  profile: { width: DECK + 4, length: WRIST.back, height: 27, groundProbeReach: WRIST.back, requiresAccess: true },
  lore: { stories: [
    'Die Stillen schmiedeten mit den Händen. Zwei davon halten die Werkstatt bis heute über der Glut, und keine hat je losgelassen.',
    'Tamo Reck maß den Hammer aus und rechnete eine Nacht lang. Am Morgen stand im Bordbuch: „Elf Tonnen. Griff für jemanden, der ihn gern hielt.“',
    'Auf dem Amboss liegt noch das letzte Werkstück. Es ist warm geblieben. Jorin Falk hat es nicht angefasst, sich aber danebengesetzt und zu Mittag gegessen.',
  ] },
}, p => {
  const stone = giantStones[p.appearance('Hände', ['Tuff', 'Granit', 'Bims'])]
  const melt = melts[p.appearance('Guss', ['Glut', 'Schwefel', 'Seelenfeuer'])]
  const torn = p.appearance('Ketten', ['vollzählig', 'eine gerissen']) === 'eine gerissen'
  const floor = galleryFloor(p.ground(0, 0))
  embers(p)
  hollow(p, floor)
  platform(p)
  grip(p, { ...stone, melt, thumb: 1, torn })
  p.place(grip, [0, 0, 0], { ...stone, melt, thumb: -1, torn: false }, 2)
  channels(p, melt)
  frozenPour(p, melt)
  heatPipe(p, floor, melt)
  gallery(p, floor)
  tablet(p, floor, melt)
  descent(p, floor)
  crucible(p, melt)
  anvil(p)
  workpieces[p.appearance('Werkstück', ['Ring', 'Klinge', 'Glocke'])](p)
  greatHammer(p)
  quench(p)
  hoard(p, floor)
  hatches(p, floor)
})

export default { design, siting: forgeCleft } satisfies LunarPrefab
