import { Block } from '../../../../block-ids'
import { regionalBlockIds } from '../../../../regional-block-ids'
import { definePrefab } from '../../prefab-design'
import { cottage } from '../../parts/sister-warft/cottage'
import { longhouse } from '../../parts/sister-warft/longhouse'
import { fething, shellPaths, warftMound } from '../../parts/sister-warft/mound'
import { storehouse } from '../../parts/sister-warft/storehouse'
import { cistern, oatBed, stilts } from '../../parts/sister-warft/yard'

const masonry = { Schlickziegel: regionalBlockIds.schlamm, Kalkschlämme: Block.Limewash, Rotstein: Block.FlemishBrick } as const
const revetments = { Steindecke: Block.Shale, Grassoden: Block.Meadow, Muschelkalk: Block.ShellGravel } as const

export default definePrefab({
  id: 'expedition-sister-warft', name: 'Schwesternwarft über dem Watt', family: 'sister-warft', site: 'field',
  landmark: true, infill: true, residents: ['farmer', 'villager'], trimOffset: 0,
  profile: { width: 18, length: 16, height: 22, groundProbeReach: 16, maxGroundRelief: 4, requiresAccess: true },
  lore: { stories: [
    'Die Warft ist aus Klei geschichtet, eine Karre nach der anderen. Bei Land unter steht das Wasser bis an die Böschung. Dann ist oben Platz für drei Häuser, elf Schafe und jeden, der gerade Post bringt.',
    'Im Langhaus tragen die Pfosten das Dach, nicht die Mauern. Reißt die Flut eine Wand weg, mauert man sie im Frühjahr neu. Die Pfosten sind Treibholz. Einer war einmal ein Mast und knarrt bei Westwind.',
    'Der Teich in der Mitte heißt Fething und ist fürs Vieh. Die Zisterne am Haus heißt Sood und ist für die Leute. Wer beides verwechselt, merkt es am Tee.',
  ] },
}, p => {
  const wall = masonry[p.appearance('Mauerwerk', ['Schlickziegel', 'Kalkschlämme', 'Rotstein'])]
  const foot = revetments[p.appearance('Warftfuß', ['Steindecke', 'Grassoden', 'Muschelkalk'])]
  const refuge = p.appearance('Fluchtspeicher', ['Rechts vom Fething', 'Links vom Fething']) === 'Rechts vom Fething' ? 1 : -1
  warftMound(p, { foot })
  shellPaths(p)
  fething(p)
  longhouse(p, { wall })
  cistern(p)
  stilts(p)
  p.place(cottage, [refuge * -9, 0, 5], { wall }, refuge > 0 ? 0 : 2)
  p.place(storehouse, [refuge * 9, 0, 4], { side: refuge, wall: wall === Block.Limewash ? Block.Brick : Block.Limewash })
  oatBed(p, { side: refuge > 0 ? -1 : 1 })
})
