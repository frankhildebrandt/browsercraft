import { field, fraction, hexColor, noise, shade } from 'slop3.js/materials/patterns'
import type { RGB, Sample } from 'slop3.js/materials/patterns'
import { doorKinds } from '../../world/construction'
import { Tile, doorTile } from '../../world/tiles'
import { paint } from './surface'
import { tntCap, tntSide } from './tnt'
import type { Surface } from './surface'

function wood(base: RGB, u: number, v: number) {
  return shade(base, (field(u, v, 74, 5, 833) - .5) * 27 + (noise(u, v, 110, 31) - .5) * 9)
}

export function chest(u: number, v: number, top: boolean, palette: RGB = [161, 109, 68]): Sample {
  const board = wood(palette, u, v)
  const strip = Math.min(Math.abs(u - .13), Math.abs(u - .87)) < .06
  const rim = Math.min(u, v, 1 - u, 1 - v) < .042
  const lid = !top && Math.abs(v - .32) < .024
  const clasp = !top && Math.abs(u - .5) < .085 && Math.abs(v - .355) < .087
  const rivet = strip && [0.14, .48, .87].some(y => Math.hypot(Math.min(Math.abs(u - .13), Math.abs(u - .87)), v - y) < .022)
  const bronze = clasp || rivet
  const color = bronze ? shade([189, 145, 78], v < .34 ? 28 : -15)
    : rim || strip ? shade([56, 51, 45], (noise(u, v, 19, 217) - .5) * 24)
      : lid ? [53, 34, 28] as const : shade(board, top || v < .32 ? 16 : -4)
  return { color, height: bronze ? .88 : rim || strip ? .72 : lid ? .14 : .52, roughness: bronze ? .32 : .68 }
}

function door(base: RGB, u: number, v: number, upper: boolean): Sample {
  const visible = wood(base, u, v + Number(!upper))
  const stile = Math.min(u, 1 - u)
  const depth = Math.min(stile - .13, v - (upper ? .15 : .29), .87 - v)
  const frame = depth < 0
  const bevel = depth >= 0 && depth < .035
  const line = !frame && fraction((u - .13) * 5.35) < .035
  const handle = !upper && Math.abs(u - .81) < .092 && Math.abs(v - .17) < .041
  const bolt = !upper && Math.hypot(u - .87, v - .17) < .061
  const color = handle ? [210, 160, 79] as const : bolt ? [97, 72, 51] as const
    : shade(visible, bevel ? (v < .65 ? 38 : -35) : line ? -24 : frame ? 10 : -11)
  return { color, height: handle || bolt ? .91 : frame ? .69 : bevel ? .45 : .29, roughness: handle ? .28 : .62 }
}

export function constructionSurfaces(): Record<number, Surface> {
  return {
    [Tile.ChestSide]: paint((u, v) => chest(u, v, false)),
    [Tile.ChestTop]: paint((u, v) => chest(u, v, true)),
    [Tile.TntSide]: paint(tntSide),
    [Tile.TntTop]: paint((u, v) => tntCap(u, v, true)),
    [Tile.TntBottom]: paint((u, v) => tntCap(u, v, false)),
    ...Object.fromEntries(doorKinds.flatMap(kind => {
      if (kind.finish !== undefined) return []
      const base = hexColor(kind.color)
      return [false, true].map(upper => [doorTile(kind.index, upper), paint((u, v) => door(base, u, v, upper))])
    })),
  }
}
