import { Block } from '../../../block-ids'
import type { PrefabBuilder } from '../prefab-builder'
import { slateGable } from './slate-gable'

export const windDecks = ['Offener Messstand', 'Gläserne Wetterstube', 'Winddach'] as const
type WindDeck = typeof windDecks[number]

/** Frame the summit view and leave both the stairs and the ladder usable. */
export function windSurveyDeck(p: PrefabBuilder, { w, l, shelter, window, trim, worn }: {
  w: number; l: number; shelter: WindDeck; window: number; trim: number; worn: boolean
}) {
  for (const side of [-1, 1]) {
    p.box(side * w, 1, -l, side * w, 1, l, Block.RidgeHandrail)
    p.box(side, 1, -l, side * (w - 1), 1, -l, Block.RidgeHandrail)
    p.box(side, 1, 1 - l, side, 1, 2 - l, Block.IronFence)
    p.cell(side * (w - 1), 1, l - 1, Block.SaltLantern)
  }
  p.box(-w + 1, 1, l, w - 1, 1, l, Block.RidgeHandrail)
  p.cell(0, 1, l - 2, trim)
  p.cell(0, 2, l - 2, Block.WindCollector)
  p.cell(2 - w, 0, 0, Block.BasinMosaic)
  p.cell(2 - w, 1, 0, Block.WeatherGlass)
  if (shelter !== 'Offener Messstand') p.place(weatherShelter, [2 - w, 0, 0], { shelter, window, worn })
}

/** Keep the instruments visible from the landing and shelter them where the seed calls for it. */
function weatherShelter(p: PrefabBuilder, { shelter, window, worn }: { shelter: WindDeck; window: number; worn: boolean }) {
  for (const x of [-2, 2]) {
    for (const z of [-2, 2]) p.box(x, 1, z, x, 3, z, Block.LimestoneAshlar)
  }
  if (shelter === 'Winddach') {
    p.box(-2, 3, -2, 2, 3, 2, Block.WindCloth)
    p.box(-2, 2, -1, -2, 2, 1, Block.WindCloth)
    return
  }
  for (const x of [-2, 2]) {
    p.box(x, 1, -1, x, 1, 1, Block.LimestoneAshlar)
    p.box(x, 2, -1, x, 3, 1, window + (p.rotation + 1) % 2)
  }
  p.box(-1, 1, -2, 1, 1, -2, Block.LimestoneAshlar)
  p.box(-1, 2, -2, 1, 3, -2, window + p.rotation % 2)
  p.place(slateGable, [0, 0, 0], { width: 2, length: 2, eaves: 4, wall: Block.WindAshlar,
    tile: worn ? Block.ClayRoof : Block.CopperRoof })
}
