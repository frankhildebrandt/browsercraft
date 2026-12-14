import { cells, field, fraction, hexColor, noise, shade, smooth, tint } from 'slop3.js/materials/patterns'
import type { RGB, Sample } from 'slop3.js/materials/patterns'
import { Block } from '../../world/block-ids'
import { geologyMaterials, woodSpecies } from '../../world/geology-materials'
import { geologyTile, speciesRingsTile } from '../../world/tiles'
import { paint } from './surface'
import type { Surface } from './surface'
import { rings } from './wood'

function mineralSurface(id: number, color: RGB, gem: boolean, u: number, v: number): Sample {
  const host = noise(u, v, 14, id)
  const grain = noise(u, v, 65, id + 407)
  const cluster = cells(u + host * .063, v, gem ? 5 : 8, id + 127)
  const pocket = 1 - smooth(.19, .31 + cluster.id * .12, cluster.radius)
  const face = .65 + .35 * smooth(.035, .18, cluster.boundary)
  const stone = shade([78, 78, 83], host * 31 + grain * 12)
  const crystal = shade(color, (cluster.id - .5) * 40 + (face - .72) * (gem ? 150 : 58))
  return { color: tint(stone, crystal, pocket), height: .26 + host * .26 + face * pocket * .24,
    roughness: .92 - pocket * (gem ? .64 : .22), emission: gem ? pocket * .09 : 0 }
}

function lava(u: number, v: number): Sample {
  const ripples = field(u, v, 8, 6, 1957)
  const seam = cells(u + ripples * .18, v + ripples * .12, 4, 1811).boundary
  const heat = (1 - smooth(.027, .23, seam)) * (.55 + .45 * ripples)
  const crust = tint([82, 26, 23], [165, 48, 23], ripples)
  return { color: tint(crust, [255, 127 + heat * 87, 25], heat), height: .69 - heat * .38,
    roughness: .92 - heat * .62, emission: .3 + heat * .68 }
}

function ground(id: number, color: RGB, u: number, v: number, rock: boolean, sand: boolean): Sample {
  const coarse = noise(u, v, rock ? 8 : 13, id * 31)
  const grain = noise(u, v, 61, id * 7)
  const band = Math.cos((v * 5 + 2.6 * coarse) * Math.PI * 2)
  const seams = 1 - smooth(.009, .048, Math.abs(band))
  const veins = rock && id === Block.Marble ? seams * 41 : 0
  const shadeAmount = (coarse - .5) * 48 + (grain - .5) * 26 + (sand || rock ? band * 13 : 0)
  return { color: shade(color, shadeAmount - veins), height: .27 + coarse * .34 + grain * .13,
    roughness: id === Block.Obsidian || id === Block.Marble ? .42 : .86 }
}

function foliage(id: number, color: RGB, u: number, v: number): Sample {
  const branch = field(u + v * 2, v, 23, 10, id)
  const leaf = noise(u, v, 33, id + 413)
  return { color: shade(color, (branch - .5) * 64 + (leaf - .5) * 35), height: .24 + leaf * .53,
    roughness: .81, alpha: smooth(.23, .5, branch * .56 + leaf * .44) }
}

function bark(id: number, color: RGB, u: number, v: number): Sample {
  const warp = field(u, v, 6, 5, id)
  const groove = field(u + (warp - .5) * .09, v, id === Block.RedwoodLog ? 17 : 43, 5, id * 13)
  const grain = field(u, v, 68, 12, id + 922)
  const marks = id === Block.BirchLog ? smooth(.63, .76, field(u, v, 8, 34, id + 319)) : 0
  const ridge = smooth(.2, .85, groove)
  return { color: shade(color, (ridge - .5) * 61 + (grain - .5) * 25 - marks * 115),
    height: .22 + .56 * ridge - marks * .12, roughness: .87 }
}

export function geologySurfaces(): Record<number, Surface> {
  const result: Record<number, Surface> = {}
  for (const { id, color, finish } of geologyMaterials) {
    const tintColor = hexColor(color)
    result[geologyTile(id)] = paint((u, v) => {
      switch (finish) {
        case 'lava': return lava(u, v)
        case 'ore': case 'gem': return mineralSurface(id, tintColor, finish === 'gem', u, v)
        case 'wood': return bark(id, tintColor, u, v)
        case 'leaves': return foliage(id, tintColor, u, v)
        default: return ground(id, tintColor, u, v, finish === 'rock', finish === 'sand')
      }
    })
  }
  for (const { id, color } of woodSpecies) {
    const wood = tint(hexColor(color), [239, 200, 139], .5)
    result[speciesRingsTile(id)] = paint((u, v) => {
      const original = rings(u, v)
      const distance = Math.hypot(u - .48, v - .52)
      const fiber = fraction(distance * (17 + id % 8))
      return { ...original, color: tint(original.color, shade(wood, (fiber - .5) * 38), .7) }
    })
  }
  return result
}
