import { Block, Item } from '../../../../../block-ids'
import { approach } from '../../../parts/regional/fittings'
import { definePrefab } from '../../../prefab-design'

const sizes = ['Klein', 'Gross'] as const
const paints = ['Bemalt', 'Schlicht'] as const
const roofs = ['Holz', 'Schiefer'] as const

export function hallHalf(size: typeof sizes[number]) {
  return size === 'Gross' ? 3 : 2
}

export function hallShingle(name: typeof roofs[number], quarter: boolean) {
  if (name === 'Schiefer') return quarter ? Block.SlateShingleQuarter : Block.SlateShingleHalf
  return quarter ? Block.CedarShingleQuarter : Block.CedarShingleHalf
}

export default definePrefab({
  lore: { stories: [
    'Im Langhaus schnitzte jede Familie eine Kerbe für ein gerettetes Wintertier. Als die Pfosten voll waren, wurde erstmals auch der Name des Hirten eingeritzt.',
  ] },
  id: 'court-9', name: 'Totemlanghaus', family: 'court', residents: ['villager'], site: 'field',
  profile: { width: 8, length: 8, height: 9, groundProbeReach: 8, maxGroundRelief: 6, requiresAccess: true },
  trimOffset: 0,
}, p => {
  const w = hallHalf(p.appearance('Größe', sizes))
  const painted = p.appearance('Pfähle', paints) === 'Bemalt'
  const roof = p.appearance('Dach', roofs)
  const half = hallShingle(roof, false)
  const quarter = hallShingle(roof, true)
  const sealed = p.appearance('Verschluss', ['Offen', 'Eichentor']) === 'Eichentor'
  const pole = w + 2

  p.box(-w - 1, 0, 0, w + 1, 0, 5, Block.Boards)
  p.box(-w, 1, 0, -w, 3, 4, Block.Log)
  p.box(w, 1, 0, w, 3, 4, Block.Log)
  p.box(-w, 1, 0, w, 3, 0, Block.Log)
  p.box(-w, 1, 4, w, 3, 4, Block.Log)
  if (painted) {
    p.box(-1, 3, 4, -1, 3, 4, Block.FlemishBrick)
    p.box(1, 3, 4, 1, 3, 4, Block.LimestoneAshlar)
  }
  for (let x = -w; x <= w; x++) {
    const top = 4 + w - Math.abs(x)
    for (let y = 4; y < top; y++) p.box(x, y, 0, x, y, 4, half + 2)
    p.box(x, top, 0, x, top, 4, quarter)
  }
  for (const x of [-pole, pole]) {
    p.box(x, 1, 5, x, 6, 5, Block.Log)
    if (painted) {
      p.cell(x, 2, 5, Block.FlemishBrick)
      p.cell(x, 4, 5, Block.LimestoneAshlar)
    }
    p.box(x - 2, 6, 5, x + 2, 6, 5, Block.Boards)
    p.cell(x, 7, 5, Block.RootTotem)
  }
  p.box(0, 1, 1, 0, 3, 5, Block.Air)
  p.box(1, 1, 1, 1, 3, 1, Block.Air)
  p.cell(-1, 1, 2, Block.Campfire)
  p.cell(-1, 1, 3, Block.CeramicJug)
  p.cell(1, 2, 2, Block.PaperLantern)
  p.cell(pole, 3, 5, Block.GlowMoss)
  p.box(0, 1, 0, 0, 2, 0, Block.Air)
  if (sealed) p.cell(0, 1, 0, Block.OakGate + p.rotation % 2)
  approach(p, 6)
  p.treasure(1, 1, 1, [
    { id: Item.CinderPods, count: w },
    { id: p.palette.food.item, count: 1 },
  ])

  p.describe('Hofbreite', 1)
  p.describe('Hoflänge', 6)
  p.describe('LaufY', 1)
  p.describe('ZielY', 1)
  p.describe('Steigung', 0)
  p.describe('Räume', 1)
  p.describe('TürX', 0)
  p.describe('TürY', 1)
  p.describe('TürZ', 0)
  p.describe('StandX', 0)
  p.describe('StandY', 1)
  p.describe('StandZ', 1)
  p.describe('KistenX', 1)
  p.describe('KistenY', 1)
  p.describe('KistenZ', 1)
  p.describe('MoosX', pole)
  p.describe('MoosY', 3)
  p.describe('MoosZ', 5)
})
