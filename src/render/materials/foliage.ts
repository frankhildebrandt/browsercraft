import { clamp, field, hashAt, mix, noise, shade, smooth, tint } from 'slop3.js/materials/patterns'
import type { RGB } from 'slop3.js/materials/patterns'
import { TILE_RESOLUTION } from '../../world/tiles'
import { soil } from './ground'
import { blend, paint, pixel } from './surface'
import type { Surface } from './surface'

const resolution = TILE_RESOLUTION

export function meadow(): Surface {
  const grass = paint((u, v) => {
    const growth = noise(u, v, 5, 605)
    const grain = noise(u, v, 52, 637)
    return {
      color: shade(tint([56, 77, 34], [92, 114, 49], growth), (grain - .5) * 23),
      height: .33 + grain * .17, roughness: .89 + growth * .07,
    }
  })
  scatter(grass, 3100, 617, false)
  return grass
}

export function turf(grass: Surface): Surface {
  return paint((u, v, index) => {
    const lip = .14 + field(u, 0, 10, 1, 572) * .085
    const fringe = (field(u, 0, 43, 1, 578) - .5) * .09
    const edge = noise(u, v, 48, 651) * .037
    const amount = 1 - smooth(lip + fringe, lip + fringe + .055, v + edge)
    const dirt = soil(u, v)
    const offset = index * 4
    const green: RGB = [grass.colors[offset], grass.colors[offset + 1], grass.colors[offset + 2]]
    return {
      color: tint(dirt.color, shade(green, -4), amount),
      height: mix(dirt.height, grass.heights[index] + .06, amount),
      roughness: mix(dirt.roughness, .93, amount),
    }
  })
}

export function leaves(): Surface {
  const canopy = paint((u, v) => {
    const growth = noise(u, v, 7, 545)
    const shadeNoise = noise(u, v, 19, 823)
    const gap = smooth(.28, .51, growth * .72 + shadeNoise * .28)
    return {
      color: tint([35, 56, 28], [72, 99, 41], growth),
      height: .30 + growth * .16, roughness: .83 + shadeNoise * .08, alpha: gap,
    }
  })
  scatter(canopy, 740, 953, true)
  return canopy
}

function scatter(surface: Surface, count: number, seed: number, leaf: boolean) {
  for (let index = 0; index < count; index++) {
    const x = hashAt(index, 0, 0, seed) * resolution
    const y = hashAt(index, 1, 0, seed) * resolution
    const random = hashAt(index, 2, 0, seed)
    const angle = hashAt(index, 3, 0, seed) * Math.PI * 2
    const strand = hashAt(index, 4, 0, seed)
    const growth = noise(x / resolution, y / resolution, 6, seed + 10)
    if (leaf && growth < .27 && strand > .23) continue
    const length = leaf ? mix(5, 14, random) : mix(2.5, 10, random)
    const width = leaf ? mix(1.7, 3.4, strand) : mix(.39, 1.13, strand)
    const color = leaf
      ? tint([43, 67, 28], [103, 133, 62], growth * .55 + strand * .45)
      : tint([56, 82, 35], [135, 149, 64], growth * .43 + strand * .57)
    stamp(surface, x, y, angle, length, width, color, leaf)
  }
}

/** Paint overlapping curved blades or pointed leaves across the repeating tile edges. */
function stamp(surface: Surface, x: number, y: number, angle: number, length: number, width: number, color: RGB, leaf: boolean) {
  const dx = Math.cos(angle)
  const dy = Math.sin(angle)
  const radius = Math.ceil(length / 2 + width) + 1
  for (let py = Math.floor(y) - radius; py <= y + radius; py++) {
    for (let px = Math.floor(x) - radius; px <= x + radius; px++) {
      const ox = px + .5 - x
      const oy = py + .5 - y
      const along = (ox * dx + oy * dy) / length + .5
      if (along <= 0 || along >= 1) continue
      const across = oy * dx - ox * dy - (along - .28) ** 2 * width
      const spread = leaf ? Math.sin(along * Math.PI) ** .74 : (1 - along) ** .55
      const coverage = clamp(width * spread + .45 - Math.abs(across))
      if (!coverage) continue
      const vein = leaf ? 6 * (1 - Math.min(1, Math.abs(across))) : 0
      const shadeAmount = mix(-11, 9, along) + vein - Math.abs(across) * 1.8
      const relief = leaf ? .44 + spread * .29 : .42 + along * .29
      blend(surface, pixel(px, py), shade(color, shadeAmount), relief, coverage)
    }
  }
}
