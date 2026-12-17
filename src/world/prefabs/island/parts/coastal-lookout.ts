import { Block } from '../../../block-ids'
import type { PrefabBuilder, PrefabChest } from '../prefab-builder'
import { storeys } from './building/storeys'
import { masonryWall } from './masonry-wall'
import { landwardSteps } from './signal-station/quarters'

interface Lookout {
  w: number
  l: number
  floors: number
  storey: number
  crown: 'Gläsern' | 'Gedeckt' | 'Offen'
  overhang: number
  beacon: number
  weathered: boolean
  loot: PrefabChest['loot']
}

/** Connect a dry landward entrance, service floor and guarded sea-facing deck. */
export function coastalLookout(p: PrefabBuilder, plan: Lookout) {
  const { w, l, floors, storey, weathered, loot } = plan
  const height = floors * storey
  const { stone, trim } = p.palette
  const plinth = weathered ? Block.MossedAshlar : Block.GraniteAshlar
  const daymark = weathered ? Block.TideLimestone : Block.LimeRib
  for (let x = -w; x <= w; x++) for (let z = -l; z <= l; z++) p.post(x, 0, z, plinth)
  p.box(-w, 1, -l, w, height + 3, l, Block.Air)
  const wall = { height, stone, plinth, cornice: trim }
  for (const side of [-1, 1]) {
    p.place(masonryWall, [0, 1, side * l], { ...wall, halfSpan: w })
    p.place(masonryWall, [side * w, 1, 0], { ...wall, halfSpan: l - 1 }, 1)
    for (const z of [-l, l]) p.box(side * w, 1, z, side * w, height, z, Block.GraniteAshlar)
    for (let level = 0; level < floors; level++) {
      const sill = level * storey + 2
      const slit = level % 2 ? 1 : -1
      p.box(side * w, sill, -slit, side * w, sill + 1, -slit, Block.StoneWindow + (p.rotation + 1) % 2)
      p.box(slit, sill, side * l, slit, sill + 1, side * l, Block.StoneWindow + p.rotation % 2)
      if (level === 0) continue
      p.box(-w, sill - 2, side * l, w, sill - 2, side * l, daymark)
      p.box(side * w, sill - 2, 1 - l, side * w, sill - 2, l - 1, daymark)
    }
  }
  p.box(-1, 1, -l, 1, 2, -l, Block.Air)
  p.box(-1, 3, -l, 1, 3, -l, trim)
  p.cell(-2, 1, -l + 2, Block.SurveyStone)
  p.treasure(-2, 1, 1, loot)
  p.cell(-2, 1, l - 1, Block.FreightCrate)
  p.cell(-2, 2, l - 1, Block.CeramicJug)
  if (floors > 1) p.cell(-2, storey + 1, 0, Block.ChartPlinth)
  p.box(-w - plan.overhang, height, -l, w + plan.overhang, height, l + 1, Block.SlateAshlar)
  p.place(storeys, [0, 0, 0], {
    w, l, floors, storey, floor: Block.SlateAshlar, stair: Block.SlateAshlarStairs,
    boards: Block.SlateAshlar, roof: 'Dachgarten',
  })
  p.place(lookoutDeck, [0, height, 0], plan)
  p.workspot('watch', -1, l - 1, [0, l + 4], height + 1)
  p.place(landwardSteps, [0, 0, 0], { run: l + 1 }, 2)
}

/** Set the optical fixture off the stair landing and frame the sea without blocking access. */
function lookoutDeck(p: PrefabBuilder, { w, l, crown, overhang, beacon, weathered }: Lookout) {
  const edge = w + overhang
  const metal = weathered ? Block.OxidizedCopper : Block.StormCopper
  for (const side of [-1, 1]) {
    p.box(side * edge, 1, -l, side * edge, 1, l + 1, Block.IronFence)
    p.box(-edge + 1, 1, side < 0 ? -l : l + 1, edge - 1, 1, side < 0 ? -l : l + 1, Block.IronFence)
    if (crown === 'Offen') continue
    for (const z of [-2, 2]) p.box(side * w, 1, z, side * w, 3, z, metal)
    if (crown === 'Gläsern') p.box(side * w, 2, -1, side * w, 2, 1, Block.ClearBasaltWindow + (p.rotation + 1) % 2)
  }
  p.cell(-2, 1, 0, Block.BrassPanel)
  p.cell(-2, 2, 0, beacon)
  p.cell(w - 1, 1, l, Block.CopperLantern)
  if (crown === 'Offen') return
  p.box(-w, 4, -2, w, 4, 2, metal)
  if (crown === 'Gläsern') {
    p.box(-w + 1, 2, -2, w - 1, 2, -2, Block.ClearBasaltWindow + p.rotation % 2)
    p.box(-w + 1, 5, -1, w - 1, 5, 1, Block.QuartzPillar)
    p.cell(0, 6, 0, Block.IronFence)
  }
}
