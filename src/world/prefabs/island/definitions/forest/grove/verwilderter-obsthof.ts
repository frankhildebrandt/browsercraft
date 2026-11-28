import { Block, Item } from '../../../../../block-ids'
import { definePrefab } from '../../../prefab-design'
import { woodlandPlanks } from '../../../parts/woodland-planks'

const spans = [7, 9, 11] as const
const fruits = ['Aprikosen', 'Pflaumen', 'Dornbirnen'] as const
const stands = ['Reihen', 'Einseitig', 'Lichtung'] as const
const crowns = ['Grün', 'Herbst', 'Kahl'] as const
const fruitItem = { Aprikosen: Item.AmberApricots, Pflaumen: Item.SlopePlums, Dornbirnen: Item.ThornPear } as const

/** Stack the orchard cache so later fruit finds can be added to one list. */
function furnishCache(p: {
  treasure: (x: number, y: number, z: number, loot: readonly { id: number; count: number }[]) => void
  cell: (x: number, y: number, z: number, block: number) => void
  roll: (tag: number, x?: number, z?: number) => number
  palette: { food: { item: number } }
}, x: number, z: number, item: number) {
  p.treasure(x, 1, z, [
    { id: item, count: 1 + Math.floor(p.roll(61, x, z) * 2) },
    { id: p.palette.food.item, count: 1 },
  ])
  p.cell(x, 2, z, Block.FreightCrate)
}

export default definePrefab({
  lore: { stories: [
    'Im verwilderten Hof sah eine alte Frau zum ersten Mal den Baum wieder, den sie zur Hochzeit gesetzt hatte. Im nächsten Herbst pflückten hier vier Generationen dieselben sauren Äpfel.',
  ] },
  id: 'grove-5', name: 'Verwilderter Obsthof', family: 'grove', site: 'forest',
  profile: { width: 5, length: 5, height: 4, groundProbeReach: 8, maxGroundRelief: 5, minimumDryRise: 2, requiresAccess: true },
  trimOffset: 5,
}, p => {
  const span = p.appearance('Hofmaß', spans)
  const fruit = p.appearance('Obst', fruits)
  const stand = p.appearance('Stand', stands)
  const crown = p.appearance('Krone', crowns)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const l = (span - 1) / 2
  const leaves = crown === 'Herbst' ? Block.AutumnLeaves : Block.Leaves
  const bush = fruit === 'Pflaumen' ? Block.SlopePlumBush : fruit === 'Dornbirnen' ? Block.MistBerryBramble : 0

  p.place(woodlandPlanks, [0, 0, 0], {
    halfWidth: 1, halfLength: l, center: () => 0,
    supported: z => Math.abs(z) === l || z % 3 === 0, rails: [], weathered: false,
  })
  for (let z = -l; z <= l; z++) for (const x of [-1, 0, 1]) p.cell(x, 0, z, Block.SpringLoam)
  for (let z = -l + 1; z <= l - 1; z++) {
    const planted = stand === 'Lichtung' ? Math.abs(z) === l - 1 : stand === 'Reihen' ? z % 2 === 0 : true
    if (!planted) continue
    for (const side of stand === 'Einseitig' ? [2] : [-2, 2]) {
      for (let y = 0; y <= 2; y++) p.cell(side, y, z, Block.Log)
      if (crown === 'Kahl') continue
      const outer = side > 0 ? side + 1 : side - 1
      p.cell(side, 3, z, leaves)
      p.cell(outer, 3, z, leaves)
      if (bush) p.cell(outer, 1, z, bush)
    }
  }
  for (let z = -l; z <= l; z++) p.box(0, 1, z, 0, 2, z, Block.Air)
  if (sealed) p.cell(0, 1, 0, Block.OakGate + p.rotation % 2)
  p.post(5, 0, 2, Block.SpringLoam)
  p.cell(5, 1, 2, Block.GlowMoss)
  furnishCache(p, 1, -l, fruitItem[fruit])

  p.describe('Hofbreite', p.width)
  p.describe('Hoflänge', l)
  p.describe('Räume', stand === 'Einseitig' ? 1 : 2)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', 0)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', -l)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', -l)
})
