import { Block, Item } from '../../../../block-ids'
import { definePrefab } from '../../../../prefabs/island/prefab-design'
import type { LunarPrefab } from '../../lunar-prefab'
import { plain } from '../../siting'
import { alcoves } from './alcoves'
import { fallenTip, iceFlower, sideNeedles } from './flower'
import { choir, lookout } from './gallery'
import { helix } from './helix'
import { needle, pinnacles, type Voice } from './needle'
import { FLOWER, NEEDLE } from './plan'
import { floors, portal } from './portal'

const voices = {
  Dämmerung: { heart: Block.LitLeyRune, fringe: Block.FrostBeacon, within: Block.LitLeyRune },
  Polarlicht: { heart: Block.Witchglass, fringe: Block.FrostBeacon, within: Block.Witchglass },
  Abendglut: { heart: Block.Glow, fringe: Block.LitLeyRune, within: Block.FrostBeacon },
} satisfies Record<string, Voice>
const ribs = { Schwarzreif: Block.BlackfrostIron, Violetttuff: Block.VioletTuff, Obsidian: Block.PolishedObsidian }

const design = definePrefab({
  id: 'mond-stimmenarchiv', name: 'Archiv der gefrorenen Stimmen', family: 'moon-archive', site: 'field', trimOffset: 0,
  landmark: true,
  profile: { width: FLOWER, length: FLOWER, height: NEEDLE.tip, groundProbeReach: FLOWER, requiresAccess: true },
  lore: { stories: [
    'Wenn die Stillen etwas behalten wollten, sprachen sie es als Licht ins nasse Eis und warteten bis zum Morgen. Der dauert hier vierzehn Tage. So blieb Zeit, es sich anders zu überlegen.',
    'Jorin Falk hat die Nischen gezählt und jede Schwingung notiert. Bei der siebten hielt der Stift an. Die Nische ist leer, aber sauber gefegt.',
    'Ilva Sorn wollte wissen, was die Stimmen sagen. Nach neun Wochen hatte der Empfänger den ersten Satz entziffert: „Mach bitte die Tür zu, es zieht.“',
  ] },
}, p => {
  const voice = voices[p.appearance('Stimmen', ['Dämmerung', 'Polarlicht', 'Abendglut'])]
  const rib = ribs[p.appearance('Rippen', ['Schwarzreif', 'Violetttuff', 'Obsidian'])]
  const broken = p.appearance('Spitze', ['heil', 'heil', 'heil', 'gebrochen']) === 'gebrochen'
  iceFlower(p, voice.fringe)
  sideNeedles(p)
  needle(p, voice, rib, broken)
  if (broken) fallenTip(p, voice.heart)
  floors(p)
  helix(p)
  alcoves(p)
  lookout(p, voice.within)
  pinnacles(p, rib)
  choir(p, voice.within)
  portal(p, rib, voice.heart)
  p.treasure(2, NEEDLE.gallery + 1, 4, [{ id: Item.Crystal, count: 5 }, { id: Item.Sapphire, count: 2 },
    { id: Block.FrostBeacon, count: 1 }, { id: Block.LeyLight, count: 1 }])
})

export default {
  design, siting: plain(18, 40), pads: [{ halfWidth: FLOWER + 1, halfLength: FLOWER + 1, blend: 9 }],
} satisfies LunarPrefab
