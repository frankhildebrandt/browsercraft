import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import type { RegionalShape } from './design'
import { approach } from './fittings'
import { regionalRoof, roofHeight, type Roof } from './roof'

type Plot = 'Garben' | 'Trockenbock' | 'Obstbaum' | 'Presse' | 'Quellbecken' | 'Laubengang'

/** Reserve both steps of the path before planting or installing the local crop processing equipment. */
export function terrace(form: Roof, plot: Plot): RegionalShape {
  return (p, { accent, furnishing, roof }) => {
    const { width: w, length: l, height: h, palette: { stone, beam, wood } } = p
    const layout = p.appearance('Terrassen', ['Mittelweg', 'Seitenweg links', 'Seitenweg rechts'])
    const path = layout === 'Mittelweg' ? 0 : layout === 'Seitenweg links' ? 1 - w : w - 2
    const side = path > 0 ? -1 : 1
    p.describe('Dachform', form)
    p.describe('Kultur', plot)
    for (const x of [-w, 0, w]) for (const z of [-l, -2, 0, l]) p.post(x, -1, z, stone)
    for (let z = -l; z <= l; z++) {
      const y = z <= -2 ? 2 : z <= 0 ? 1 : 0
      p.box(-w, -1, z, w, y, z, stone)
      p.box(-w, y, z, w, y, z, wood)
      const step = z === -2 || z === 0
      p.box(path, y, z, path + 1, y, z, step ? Block.StoneStairs + (p.rotation + 2) % 4 : accent)
      if (z < 1 || z % 2 === 0) continue
      for (let x = -w; x <= w; x++) {
        if (x === path || x === path + 1 || Math.abs(x) < 2 || Math.sign(x) === side) continue
        p.cell(x, 0, z, Block.RootLoam)
        p.cell(x, 1, z, Math.abs(x) === w ? furnishing : p.palette.food.block)
      }
    }

    const cover = { width: w, length: l - 2, eaves: h + 1, rise: .6, tile: roof ?? accent, form }
    const front = l - 4
    for (const x of [-w, w]) {
      const top = roofHeight(cover, x, 0)
      p.box(x, 3, -l, x, top - 1, -l, beam)
      p.box(x, 1, front, x, top - 1, front, beam)
    }
    for (let x = -w; x <= w; x++) {
      p.box(x, 3, -l, x, roofHeight(cover, x, 2 - l) - 1, -l, stone)
      p.cell(x, h, front, accent)
    }
    p.place(regionalRoof, [0, 0, -2], cover)
    p.lantern(side * (w - 1), 3, 1 - l)
    garden(p, plot, side, accent)
    approach(p, l + 1, 0, path)
  }
}

function garden(p: IslandPrefab, plot: Plot, side: number, accent: number) {
  const { width: w, length: l, palette: { beam, wood, stone } } = p
  const x = side * (w - 1)
  const back = l - 3
  if (plot === 'Obstbaum') {
    p.box(x, 1, l - 1, x, 4, l - 1, beam)
    p.box(x - 1, 4, l - 2, x + 1, 4, l, Block.MapleLeaves)
    p.box(x - side, 5, l - 2, x, 5, l, Block.MapleLeaves)
    p.box(x, 6, l - 2, x, 6, l - 1, Block.MapleLeaves)
    p.box(x - side, 3, l - 1, x, 3, l - 1, beam)
    p.cell(x + side, 3, l - 2, p.palette.food.block)
    p.cell(x - side, 3, l, p.palette.food.block)
    p.cell(x, 1, back, Block.WickerBlock)
  }
  if (plot === 'Garben') {
    p.box(x, 1, back, x + side, 1, l - 1, Block.HayBale)
    p.box(x, 2, back, x, 2, l - 2, Block.HayBale)
    p.cell(x, 3, back, Block.RopeCoil)
    p.box(x, 1, l, x, 4, l, beam)
    p.box(x - side, 4, l, x + side, 4, l, beam)
    for (const u of [x - side, x + side]) p.box(u, 2, l, u, 3, l, Block.WindCloth)
  }
  if (plot === 'Quellbecken') {
    p.box(x - 1, 1, back, x + 1, 1, l, stone)
    p.box(x, 1, back + 1, x, 1, l - 1, Block.Water)
    p.box(x, 2, back, x, 3, back, accent)
    for (const u of [x - 1, x + 1]) p.box(u, 2, back, u, 4, back, Block.Marble)
    p.box(x - 1, 5, back, x + 1, 5, back, Block.IvoryTile)
    p.cell(x, 4, back, Block.ShellRelief)
    p.cell(x, 6, back, Block.StoneHalf)
    p.cell(x + side, 2, l - 1, Block.CeramicJug)
  }
  if (plot === 'Presse' || plot === 'Trockenbock') {
    for (const z of [back, l]) p.box(x, 1, z, x, 3, z, beam)
    p.box(x, 4, back, x, 4, l, wood)
    if (plot === 'Presse') {
      p.box(x, 2, l - 2, x, 3, l - 2, beam)
      p.box(x - 1, 1, l - 2, x + 1, 1, l - 1, accent)
      p.cell(x + side, 2, l - 1, Block.CeramicJug)
    } else {
      p.box(x, 1, back + 1, x, 1, l - 1, Block.BirchLog)
      p.box(x, 3, back + 1, x, 3, l - 1, Block.WindCloth)
    }
  }
  if (plot === 'Laubengang') {
    for (const u of [x - 1, x + 1]) {
      for (const z of [back, l]) p.box(u, 1, z, u, 3, z, accent)
      p.box(u, 4, back, u, 4, l, beam)
    }
    for (let z = back; z <= l; z += 2) p.box(x - 1, 5, z, x + 1, 5, z, wood)
    p.box(x + side, 5, back, x + side, 5, l, Block.Leaves)
    p.box(x - side, 5, back + 1, x - side, 5, l, Block.Leaves)
    p.box(x, 5, l - 1, x, 5, l, Block.Leaves)
    p.cell(x, 1, back, Block.StonePlanter)
    p.cell(x, 2, back, Block.Moonbell)
  }
}
