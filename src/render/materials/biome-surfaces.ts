import { cells, field, fraction, noise, shade, smooth, tint } from 'slop3.js/materials/patterns'
import type { Sample } from 'slop3.js/materials/patterns'
import { terrainBlocks } from '../../blocks/definitions/terrain/catalog'
import type { TerrainBlock } from '../../blocks/families/terrain-block'
import { biomeTile } from '../../world/tiles'
import { paint } from './surface'
import type { Surface } from './surface'

function sample(definition: TerrainBlock, u: number, v: number): Sample {
  const { id: block, palette, render } = definition
  const { dark, light, pattern } = palette
  const broad = noise(u, v, 6, block * 13)
  const grain = noise(u, v, 47, block * 17)
  const base = broad * .68 + grain * .32
  const color = tint(dark, light, base)
  const texture = { color, height: .29 + base * .38, roughness: .89 }
  switch (pattern) {
    case 'grain': return { ...texture, color: shade(color, (grain - .5) * 30) }
    case 'bands': {
      const band = .5 + .5 * Math.cos((v * 7 + .55 * broad) * Math.PI * 2)
      return { ...texture, color: tint(dark, light, base * .72 + band * .28), height: texture.height + band * .11 }
    }
    case 'clods': {
      const relief = smooth(.32, .67, noise(u, v, 24, block))
      return { ...texture, color: shade(color, (relief - .5) * 26), height: texture.height + relief * .13 }
    }
    case 'snow-cap': {
      const stone = shade(color, (noise(u, v, 24, block) - .5) * 27)
      const rim = .20 + field(u, v, 7, 3, block) * .22 + grain * .13
      const snow = 1 - smooth(rim - .025, rim + .045, v)
      return { color: tint(stone, [224 + grain * 26, 234 + grain * 17, 242 + grain * 11], snow),
        height: texture.height * (1 - snow) + snow * (.62 + grain * .09), roughness: .94 }
    }
    case 'leaves': {
      const veins = field(u + v * 2, v, 18, 8, block)
      return { ...texture, color: shade(color, (veins - .5) * 34), alpha: smooth(.28, .56, broad * .69 + veins * .31) }
    }
    case 'needles': {
      const fibres = field(u + v * 3, v, 49, 8, block)
      return { ...texture, color: shade(color, (fibres - .5) * 39),
        alpha: render === 'foliage' ? smooth(.27, .54, broad * .75 + fibres * .25) : 1 }
    }
    case 'reeds':
    case 'bamboo': {
      const stalk = .5 + .5 * Math.cos((u * (pattern === 'bamboo' ? 5 : 11) + (broad - .5) * .35) * Math.PI * 2)
      const ring = smooth(.87, .96, fraction(v * 4 + broad * .13))
      return { ...texture, color: shade(color, stalk * 36 - ring * 32), height: stalk * .85, alpha: smooth(.28, .63, stalk) }
    }
    case 'cactus': {
      const rib = .5 + .5 * Math.cos(u * 7 * Math.PI * 2)
      const spine = smooth(.87, .98, grain) * smooth(.53, .83, rib)
      return { ...texture, color: tint(shade(color, (rib - .5) * 39), [229, 215, 149], spine), height: .24 + rib * .54 }
    }
    case 'brick': {
      const row = Math.floor(v * 4)
      const brick = fraction(u * 2 + row * .5)
      const mortar = Math.min(brick, 1 - brick, fraction(v * 4), 1 - fraction(v * 4))
      const face = smooth(.022, .053, mortar)
      return { ...texture, color: tint([149, 140, 126], color, face), height: .16 + face * (.44 + grain * .1) }
    }
    case 'ice': {
      const seam = cells(u, v, 4, block).boundary
      return { ...texture, color: tint(light, color, smooth(.022, .14, seam)), roughness: .36, height: .43 + grain * .08 }
    }
    case 'cracks': {
      const vein = Math.abs(noise(u, v, 12, block) - .5)
      const edge = smooth(.009, .057, vein)
      return { ...texture, color: shade(color, (edge - 1) * 28), height: .17 + edge * .37 + grain * .11,
        roughness: palette.roughness ?? .91 }
    }
    case 'embers': {
      const pocket = cells(u, v, 5, block)
      const heat = (1 - smooth(.018, .113, pocket.boundary)) * (.43 + grain * .57)
      return { ...texture, color: tint(color, [245, 94, 24], heat), height: texture.height - heat * .3, emission: heat * .93 }
    }
    case 'coral': {
      const pit = cells(u, v, 15, block).radius
      const shell = smooth(.13, .32, pit)
      return { ...texture, color: tint(dark, color, shell), height: .16 + shell * .52, roughness: .86 }
    }
  }
}

export function biomeSurfaces(): Record<number, Surface> {
  return Object.fromEntries(terrainBlocks.map(block =>
    [biomeTile(block.id), paint((u, v) => sample(block, u, v))]))
}
