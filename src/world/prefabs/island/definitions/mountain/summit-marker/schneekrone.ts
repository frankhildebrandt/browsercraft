import { Block, Item } from '../../../../../block-ids'
import { ridgePath } from '../../../parts/ridge-path'
import { definePrefab } from '../../../prefab-design'

const spans = [4, 6, 8] as const
const forms = ['Ring', 'Halbmond', 'Spitze'] as const
const stones = ['Granit', 'Schiefer', 'Bruchstein'] as const

export { ridgeCourse as crownCourse } from '../../../parts/ridge-path'

/** Crown stones around the far end, clear of the walked cells. */
export function crownCells(form: typeof forms[number]): { x: number, z: number, high: number }[] {
  if (form === 'Halbmond') return [
    { x: 2, z: 0, high: 1 }, { x: -2, z: 0, high: 1 },
    { x: 2, z: -1, high: 1 }, { x: -2, z: -1, high: 1 },
  ]
  if (form === 'Spitze') return [
    { x: 2, z: 0, high: 4 }, { x: -2, z: 0, high: 1 }, { x: 0, z: -1, high: 2 },
  ]
  return [
    { x: 2, z: 0, high: 1 }, { x: -2, z: 0, high: 1 },
    { x: 2, z: -1, high: 1 }, { x: -2, z: -1, high: 1 },
    { x: 0, z: -1, high: 1 },
  ]
}

export default definePrefab({
  lore: { stories: [
    'Die Schneekrone glitzerte einst bis in die Schlafkammer eines kranken Kindes. Als der Schnee schmolz, legte der Vater einen hellen Stein an die Stelle. Das Leuchten blieb.',
  ] },
  id: 'summit-marker-6', name: 'Schneekrone', family: 'summit-marker', site: 'mountain',
  profile: { width: 5, length: 6, height: 10, groundProbeReach: 10, maxGroundRelief: 10, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 5,
}, p => {
  const span = p.appearance('Gratweg', spans)
  const form = p.appearance('Form', forms)
  const stoneName = p.appearance('Stein', stones)
  const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Bruchstein' ? Block.MossCobble : Block.GraniteAshlar
  const { top } = ridgePath(p, span, stone)

  for (const cell of crownCells(form)) {
    p.cell(cell.x, top.deck, cell.z, stone)
    for (let y = 1; y <= cell.high; y++) p.cell(cell.x, top.deck + y, cell.z, stone)
    p.cell(cell.x, top.deck + cell.high + 1, cell.z, Block.Snow)
  }
  p.treasure(1, top.deck + 1, 0, [
    { id: Item.FrostSloes, count: 1 + Math.floor(p.roll(61, 1, 0) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
  p.post(-4, top.deck, 1, stone)
  p.cell(-4, top.deck + 1, 1, Block.GlowMoss)

  p.describe('Räume', crownCells(form).length)
})
