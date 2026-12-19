import { Block, Item } from '../../../../block-ids'
import { definePrefab } from '../../../../prefabs/island/prefab-design'
import type { LunarPrefab } from '../../lunar-prefab'
import { plain } from '../../siting'
import { airlock, lifeSupport } from './airlock'
import { CROWN, DOME_HALF, gardenDome } from './dome'
import { homestead, lawn, pond } from './planting'
import { homeTree, trees } from './tree'

const crops = { Windkorn: Block.WindgrainPatch, Taukappen: Block.DewcapPatch, Sonnenkapseln: Block.SunpodPatch }
const ribs = { Weiß: Block.WhiteStrake, Kupfer: Block.BeatenCopper, Grünspan: Block.OxidizedCopper }

const design = definePrefab({
  id: 'mond-heimwehgarten', name: 'Heimwehgarten', family: 'moon-garden', site: 'field', trimOffset: 0,
  profile: { width: DOME_HALF, length: DOME_HALF + 4, height: CROWN + 3, groundProbeReach: DOME_HALF, requiresAccess: true },
  lore: { stories: [
    'Siebenundvierzig Kilogramm Muttererde flogen mit der dritten Rakete, versteckt unter den Sauerstoffflaschen. Die Gärtnerin trug sie als „Dichtungsmasse“ in die Frachtliste ein.',
    'Der Baum wächst hier oben schneller als zu Hause, weil ihn kaum etwas nach unten zieht. Jeden Monat wird die Krone gestutzt, damit sie das Glas nicht sprengt. Das Laub heben sie auf. Für den Herbst.',
    'Auf der Bank sitzt man mit Blick auf die Erde. In das Holz ist geritzt: „Da unten ist jetzt Frühling.“ Darunter steht in anderer Schrift: „Hier auch.“',
  ] },
}, p => {
  lawn(p)
  pond(p)
  gardenDome(p, ribs[p.appearance('Rippen', ['Weiß', 'Kupfer', 'Grünspan'])])
  homeTree(p, trees[p.appearance('Baum', ['Ahorn', 'Birke', 'Apfelbaum'])])
  homestead(p, crops[p.appearance('Beet', ['Windkorn', 'Taukappen', 'Sonnenkapseln'])])
  airlock(p)
  lifeSupport(p)
  p.treasure(5, 1, -1, [{ id: Item.Sunpods, count: 4 }, { id: Item.Dewcaps, count: 3 }, { id: Item.Glass, count: 6 }])
})

export default {
  design, siting: plain(12, 16), pads: [{ halfWidth: DOME_HALF + 4, halfLength: DOME_HALF + 4, blend: 7 }],
} satisfies LunarPrefab
