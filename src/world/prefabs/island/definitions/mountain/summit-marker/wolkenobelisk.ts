import { Block, Item } from '../../../../../block-ids'
import { ridgePath } from '../../../parts/ridge-path'
import { definePrefab } from '../../../prefab-design'

const spans = [4, 6, 8] as const
const tips = ['Stumpf', 'Nadel', 'Wolke'] as const
const stones = ['Marmor', 'Granit', 'Schiefer'] as const

export { ridgeCourse as obeliskCourse } from '../../../parts/ridge-path'

/** Shaft height above the deck, before the tip. */
export function obeliskRise(tip: typeof tips[number]): number {
  if (tip === 'Nadel') return 7
  if (tip === 'Wolke') return 5
  return 4
}

export default definePrefab({
  lore: { stories: [
    'Den Obelisken sah man manchmal über den Wolken, noch ehe man den Berg erahnte. Ein verirrter Pilot beschrieb später nur diesen Schatten. Danach konnten die Kartierer seine Route wiederfinden.',
  ] },
  id: 'summit-marker-7', name: 'Wolkenobelisk', family: 'summit-marker', site: 'mountain',
  profile: { width: 5, length: 6, height: 14, groundProbeReach: 10, maxGroundRelief: 10, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 6,
}, p => {
  const span = p.appearance('Gratweg', spans)
  const tip = p.appearance('Spitze', tips)
  const stoneName = p.appearance('Stein', stones)
  const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Granit' ? Block.GraniteAshlar : Block.MarbleTiles
  const { top } = ridgePath(p, span, stone)
  const rise = obeliskRise(tip)

  for (const x of [2, 3]) {
    p.cell(x, top.deck, 0, stone)
    p.cell(x, top.deck + 1, 0, stone)
  }
  for (let y = 2; y <= rise; y++) p.cell(2, top.deck + y, 0, stone)
  if (tip === 'Wolke') {
    p.cell(2, top.deck + rise + 1, 0, Block.Snow)
    p.cell(3, top.deck + rise + 1, 0, Block.Snow)
    p.cell(2, top.deck + rise + 2, 0, Block.Snow)
  } else if (tip === 'Nadel') p.cell(2, top.deck + rise + 1, 0, stone)
  else p.cell(2, top.deck + rise + 1, 0, Block.SurveyStone)
  for (const z of [-1, 1]) {
    p.post(2, top.deck + 1, z, stone)
    p.cell(2, top.deck + 2, z, Block.SlateMosaic)
  }
  p.post(-2, top.deck + 1, 0, stone)
  p.cell(-2, top.deck + 2, 0, Block.SurveyStone)
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.Sunprism, count: 1 },
    { id: p.palette.food.item, count: 1 },
  ])
  p.post(-4, top.deck, 1, stone)
  p.cell(-4, top.deck + 1, 1, Block.GlowMoss)

  p.describe('Räume', 1)
  p.describe('Schaft', rise)
})
