import { tint, type Sample } from 'slop3.js/materials/patterns'

/** Silver busbars, clipped silicon wafers and reflective glass over a dark backing. */
export function solarCells(u: number, v: number): Sample {
  if (Math.min(u, 1 - u, v, 1 - v) < .024) return { color: [141, 162, 181], height: .58, roughness: .42 }
  const x = Math.abs(u * 4 % 1 - .5), y = Math.abs(v * 4 % 1 - .5)
  if (Math.max(x, y) > .465 || x + y > .81) return { color: [11, 24, 49], height: .36, roughness: .46 }
  if (x < .025) return { color: [119, 164, 201], height: .51, roughness: .29 }
  const reflection = .32 + .22 * Math.cos(9 * u + 6 * v) + .16 * Math.cos(120 * v)
  return { color: tint([13, 30, 78], [60, 127, 185], reflection), height: .47, roughness: .24 }
}
