import { Block, Item } from '../../../../block-ids'
import { definePrefab } from '../../prefab-design'
import { storeys } from '../../parts/building/storeys'
import { masonryWall } from '../../parts/masonry-wall'
import { landwardSteps } from '../../parts/signal-station/quarters'
import { windDecks, windSurveyDeck } from '../../parts/wind-survey-deck'

export default definePrefab({
  lore: { stories: [
    'Die Kalkwarte war nach jedem Staubsturm weiß wie der Grat selbst. Die Wächterin hing ihre rote Schürze hinaus. An diesem Fleck fand eine ganze Karawane ihre Richtung wieder.',
  ] },
  id: 'grauweite-windwarte', name: 'Kalkgratwarte', site: 'mountain', family: 'steppe-watch', landmark: true,
  profile: { width: 5, length: 5, height: 14, groundProbeReach: 7, maxGroundRelief: 10,
    faceUphill: 'back', requiresAccess: true }, trimOffset: 2,
}, p => {
  const { width: w, length: l } = p
  const height = p.appearance('Plattformhöhe', [8, 10, 12])
  const plan = p.appearance('Grundriss', ['Abgefaste Ecken', 'Strebepfeiler'])
  const shelter = p.appearance('Messplatz', windDecks)
  const marked = p.appearance('Kennung', ['Wellenband', 'Kalkband']) === 'Wellenband'
  const worn = p.appearance('Erhaltung', ['Unversehrt', 'Windgeschliffen']) === 'Windgeschliffen'
  const amber = p.appearance('Scheiben', ['Bernstein', 'Klar']) === 'Bernstein'
  const storey = height / 2
  const stone = Block.WindAshlar, floor = Block.LimestoneAshlar
  const trim = marked ? Block.WaveCarving : Block.LimeRib
  const plinth = worn ? Block.MossedAshlar : Block.WindLimestone
  const window = amber ? Block.RootAmberGlass : Block.ClearBasaltWindow
  const wall = { height, stone, plinth, cornice: trim }

  p.foundation(w, l, floor)
  p.box(-w, 1, -l, w, height + 2, l, Block.Air)
  for (const side of [-1, 1]) {
    p.place(masonryWall, [0, 1, side * l], { ...wall, halfSpan: w - 1 })
    p.place(masonryWall, [side * w, 1, 0], { ...wall, halfSpan: l - 1 }, 1)
    for (const end of [-1, 1]) {
      p.box(side * w, 1, end * (l - 1), side * w, height - 1, end * (l - 1), plinth)
      if (plan === 'Strebepfeiler') p.box(side * w, 1, end * l, side * w, 4, end * l, stone)
    }
    for (const y of [2, storey + 2]) {
      p.box(side * w, y, -1, side * w, y + 1, 1, window + (p.rotation + 1) % 2)
    }
    p.box(side * w, storey, 2 - l, side * w, storey, l - 2, trim)
    p.cell(side * (w - 2), 3, l - 1, Block.SaltLantern)
    p.box(side * 2, 1, l, side * 2, 3, l, Block.LimeRib)
    p.box(side, storey + 2, l, side * 2, storey + 3, l, window + p.rotation % 2)
  }
  for (const y of [2, storey + 2]) for (const x of [-1, 1]) {
    p.box(x, y, -l, x, y + 1, -l, window + p.rotation % 2)
  }
  p.box(-2, 4, l, 2, 4, l, trim)
  p.box(-2, storey + 1, l, 2, storey + 1, l, Block.LimeRib)
  p.box(-1, 1, l, 1, 3, l, Block.Air)
  p.place(landwardSteps, [0, 0, 0], { run: l + 1 })

  p.box(-w, height, -l, w, height, l, floor)
  p.place(storeys, [0, 0, 0], { w, l, floors: 2, storey, floor, stair: Block.LimestoneStairs, boards: stone, roof: 'Dachgarten' })
  p.box(0, 1, 1 - l, 0, height + 1, 1 - l, Block.IronLadder + (p.rotation + 2) % 4)
  p.cell(0, height + 1, -l, stone)

  p.cell(1 - w, 1, 2, Block.Bench)
  p.cell(1 - w, 1, 0, Block.RopeCoil)
  p.treasure(2 - w, 1, 1, [{ id: Block.SaltLantern, count: 1 }, { id: Item.Glass, count: 2 + Math.floor(p.roll(92) * 4) }])
  p.cell(2 - w, storey + 1, -1, Block.ChartPlinth)
  p.cell(1 - w, storey + 1, 2, Block.WoodenSeat)
  p.cell(1 - w, storey + 1, 3, Block.SaltLantern)
  p.place(windSurveyDeck, [0, height, 0], { w, l, shelter, window, trim, worn })
})
