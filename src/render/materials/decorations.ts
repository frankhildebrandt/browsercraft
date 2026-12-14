import { cells, field, fraction, hexColor, noise, shade, tint } from 'slop3.js/materials/patterns'
import type { RGB, Sample } from 'slop3.js/materials/patterns'
import { Block } from '../../world/block-ids'
import { decorativeBlocks } from '../../blocks/definitions/decoration/catalog'
import type { DecorationPattern } from '../../world/decorations'
import { decorativeTile } from '../../world/tiles'
import { expeditionFinishes } from './expedition-finishes'
import { housemark } from './housemark'
import { seedVaultFinishes } from './seed-vault-finishes'
import { discoveryFinishes } from './discovery-finishes'
import type { DecorationFace, DecorationFinish } from './expedition-finishes'
import { citadelFinishes } from './citadel-finishes'
import { crownFinishes } from './crown-finishes'
import { steppeFinishes } from './steppe-finishes'
import { necropolisFinishes } from './necropolis-finishes'
import { floraFinishes } from './flora-finishes'
import { hideFinishes } from './hide-finishes'
import { plasterFinishes } from './plaster-finishes'
import { ruralFinishes } from './rural-finishes'
import { linerFinishes } from './liner-finishes'
import { paint } from './surface'
import type { Surface } from './surface'

const seam = (x: number) => Math.min(fraction(x), 1 - fraction(x))

function masonry({ u, v, id, color }: DecorationFace, rows: number, wide: boolean): Sample {
  const row = Math.floor(v * rows)
  const joint = Math.min(seam(u * (wide && row % 2 ? 3 : 2) + row * .5), seam(v * rows))
  const warmth = (noise(u, v, 4, id * 3) - .5) * 25
  return { color: shade(color, joint < .053 ? -41 : warmth + (joint < .09 ? 12 : 0)),
    height: joint < .053 ? .21 : .65, roughness: .86 }
}

function timber(u: number, v: number, id: number, color: RGB): RGB {
  return shade(color, (field(u, v, 9, 74, id) - .5) * 29 + Math.sin(v * 211 + noise(u, v, 8, id) * 2) * 4)
}

const bookColors: readonly RGB[] = [[119, 51, 52], [43, 82, 91], [145, 108, 59], [81, 61, 99], [68, 100, 72]]
const finishes: Record<DecorationPattern, DecorationFinish> = {
  ...expeditionFinishes,
  ...citadelFinishes,
  ...discoveryFinishes,
  forkMark: face => housemark(face, true),
  archMark: face => housemark(face, false),
  ...seedVaultFinishes,
  ...floraFinishes,
  ...necropolisFinishes,
  ...steppeFinishes,
  ...crownFinishes,
  ...plasterFinishes,
  ...ruralFinishes,
  ...hideFinishes,
  ...linerFinishes,
  brick: face => masonry(face, 3, false),
  quartzCourses: ({ u, v, id, color }) => {
    const row = Math.floor(v * 6)
    const horizontal = seam(v * 6)
    const vertical = seam(u + (row % 3) * .34 + .11)
    const joint = horizontal < .04 || vertical < .009
    const bands = field(u, v, 3, 42, id) * 23 + Math.sin(v * Math.PI * 48 + Math.sin(u * Math.PI * 2)) * 3
    return { color: shade(color, joint ? -31 : bands - 9 + (row % 3) * 4),
      height: joint ? .30 : .59 + bands * .0016, roughness: joint ? .84 : .54 }
  },
  ashlar: face => masonry(face, 2, true),
  tiles: ({ u, v, color }) => {
    const vein = Math.abs(Math.sin((u * 1.5 - v + noise(u, v, 5, 94) * .26) * 18))
    const joint = Math.min(seam(u * 2), seam(v * 2)) < .027
    return { color: shade(color, joint ? -48 : vein < .19 ? -27 : 5), height: joint ? .26 : .69, roughness: .38 }
  },
  relief: ({ u, v, edge, color }) => {
    const diamond = Math.abs(u - .5) + Math.abs(v - .5)
    const band = edge < .065 || Math.abs(diamond - .365) < .032 || diamond < .13
    return { color: shade(color, band ? 28 : diamond < .36 ? -19 : -3), height: band ? .78 : .34, roughness: .77 }
  },
  glaze: ({ u, v, edge, color }) => {
    const rosette = Math.sin(u * Math.PI * 4) * Math.sin(v * Math.PI * 4)
    return { color: edge < .028 ? [37, 47, 49] : tint(color, [227, 174, 104], Math.max(0, rosette) ** 3 * .89),
      height: edge < .028 ? .25 : .63, roughness: .31 }
  },
  rosette: ({ u, v, edge, color, id }) => {
    const angle = Math.atan2(v - .5, u - .5)
    const radius = Math.hypot(u - .5, v - .5)
    const petal = radius < .245 + Math.cos(angle * 8) * .085
    const rim = Math.abs(radius - .385) < .016 || Math.abs(edge - .055) < .018
    const raised = petal || rim || radius < .055
    const ink = id === Block.DelftTile ? [229, 226, 206] as const : shade(color, 42)
    return { color: raised ? tint(color, ink, rim ? .48 : .88) : shade(color, -12), height: raised ? .74 : .43, roughness: .48 }
  },
  mosaic: ({ u, v, color }) => {
    const tessera = Math.floor(u * 5) + Math.floor(v * 5)
    const joint = Math.min(seam(u * 5), seam(v * 5)) < .063
    return { color: shade(color, joint ? -42 : (tessera % 4 - 1.5) * 19), height: joint ? .24 : .58, roughness: .67 }
  },
  metal: ({ u, v, edge, color, id }) => {
    const rivet = Math.hypot(Math.abs(u - .5) - .4, Math.abs(v - .5) - .4) < .035
    const patina = Math.max(0, (noise(u, v, 9, 623) - .39)) * .68
    const oxidized = id === Block.CopperPanel || id === Block.OxidizedCopper || id === Block.CopperLantern
    return { color: rivet ? shade(color, 57)
      : tint(shade(color, edge < .055 ? -27 : 10), oxidized ? [52, 119, 105] : [105, 113, 126], patina),
    height: rivet ? .93 : edge < .055 ? .38 : .7, roughness: .39 }
  },
  pillar: ({ u, v, color }) => {
    const flute = Math.cos(u * Math.PI * 12)
    const cap = v < .095 || v > .905
    return { color: shade(color, cap ? 13 : flute * 19), height: cap ? .8 : .53 + flute * .17, roughness: .45 }
  },
  polished: ({ u, v, edge, id, color }) => {
    const vein = Math.sin((u - v * .6 + noise(u, v, 8, id) * .2) * 38)
    return { color: shade(color, edge < .035 ? -22 : vein > .93 ? 35 : vein * 6), height: edge < .035 ? .54 : .63, roughness: .34 }
  },
  terrazzo: ({ u, v, id, edge, color }) => {
    const chip = cells(u, v, 15, id)
    const accent: RGB[] = [[138, 77, 63], [73, 113, 106], [220, 175, 116], [108, 94, 121]]
    return { color: edge < .02 ? shade(color, -30) : chip.radius < .31 && chip.boundary > .14 ? accent[Math.floor(chip.id * 4)] : color,
      height: .62, roughness: .46 }
  },
  roof: ({ u, v, color }) => {
    const row = Math.floor(v * 3)
    const flute = Math.sin((u * 3 + row * .5) * 2 * Math.PI)
    const lap = fraction(v * 3)
    return { color: shade(color, lap < .07 ? -42 : flute * 19 + lap * 12), height: .46 + flute * .145 + lap * .22, roughness: .69 }
  },
  parquet: ({ u, v, id, color }) => {
    const swivel = (Math.floor(u * 4) + Math.floor(v * 4)) % 2 === 0
    const [along, across] = swivel ? [u, v] : [v, u]
    const joint = Math.min(seam(along * 4) * 3, seam(across * 12))
    const grain = timber(along, across, id, shade(color, swivel ? 14 : -11))
    return { color: shade(grain, joint < .047 ? -39 : 0), height: joint < .047 ? .25 : .66, roughness: .52 }
  },
  boards: ({ u, v, id, color }) => {
    const joint = seam(v * 5) < .043
    return { color: timber(u, v, id, shade(color, joint ? -36 : 0)), height: joint ? .26 : .66, roughness: .63 }
  },
  panel: ({ u, v, id, edge, color }) => {
    const trim = edge < .08 || Math.abs(edge - .19) < .025
    return { color: timber(v, u, id, shade(color, trim ? 26 : -13)), height: trim ? .78 : .39, roughness: .6 }
  },
  books: ({ u, v, id, edge, color }) => {
    const row = fraction(v * 3), spine = Math.floor(u * 11)
    const frame = edge < .068 || row < .13
    const gap = seam(u * 11) < .075 || row > .72 + (spine % 4) * .046
    const strip = row > .56 && row < .62
    return { color: frame ? timber(u, v, id, color) : gap ? shade(color, -42) :
      shade(bookColors[(spine + Math.floor(v * 3) * 3) % bookColors.length], strip ? 52 : 0),
    height: frame ? .8 : gap ? .25 : .62,
    roughness: .74 }
  },
  canvas: ({ u, v, id, edge, color }) => {
    const yarn = Math.cos(u * 310) * Math.cos(v * 325)
    const stitching = Math.abs(edge - .065) < .012 && fraction(Math.max(u, v) * 36) < .56
    const fold = field(u, v, 6, 2, id) - .5
    return { color: shade(color, (stitching ? 26 : edge < .07 ? -12 : 0) + yarn * 5 + fold * 29),
      height: stitching ? .72 : .47 + yarn * .05, roughness: .94 }
  },
  hay: ({ u, v, id, color }) => {
    const ties = Math.abs(Math.abs(u - .5) - .23) < .028
    const fibers = field(u + .13 * v, v, 88, 7, id) - .5
    return { color: shade(color, ties ? -72 : fibers * 85), height: ties ? .78 : .48 + fibers * .28, roughness: .92 }
  },
  weave: ({ u, v, color }) => {
    const warp = (Math.floor(u * 20) + Math.floor(v * 20)) % 2 === 0
    const ridge = Math.sin((warp ? u : v) * 20 * Math.PI * 2)
    return { color: shade(color, ridge * 18 + (warp ? 11 : -13)), height: .56 + ridge * .19, roughness: .86 }
  },
  rug: ({ u, v, edge, id, color }) => {
    const dx = Math.abs(u - .5), dy = Math.abs(v - .5)
    const diamond = Math.abs(dx + dy - .31) < .036 || dx + dy < .13
    const star = Math.min(dx, dy) < .045 && Math.max(dx, dy) < .31
    const mark = id === Block.BlueCarpet ? star || diamond && Math.abs(dx - dy) < .064 : diamond
    const stripe = edge < .075 || Math.abs(edge - .115) < .017
    const yarn = Math.sin(u * 96 * Math.PI) * Math.sin(v * 96 * Math.PI) * 8
    return { color: mark || stripe ? shade(tint(color, [237, 192, 121], .68), yarn) : shade(color, yarn),
      height: .55 + yarn * .012, roughness: .94 }
  },
  seat: ({ u, v, id, color }) => ({
    color: timber(u, v, id, shade(color, v < .33 ? 20 : -14)), height: .61, roughness: .77,
    alpha: Number(v < .33 || u < .20 || u > .80 || Math.abs(v - .73) < .06),
  }),
  planter: ({ u, v, id, color }) => {
    const rim = v < .15 || v > .87
    const stripe = Math.abs(v - .22) < .027
    return { color: shade(color, rim ? 19 : stripe ? -24 : (noise(u, v, 8, id) - .5) * 14),
      height: rim ? .8 : stripe ? .35 : .56, roughness: .84 }
  },
  soil: ({ u, v, id, edge, color }) => {
    const bed = tint([78, 57, 42], [107, 130, 69], Math.max(0, noise(u, v, 15, id) - .42) * 1.65)
    return { color: edge < .13 ? shade(color, 16) : shade(bed, (noise(u, v, 80, id) - .5) * 35),
      height: edge < .13 ? .78 : .35, roughness: .96 }
  },
  mossStone: ({ u, v, id, color }) => {
    const rock = cells(u, v, 4, id)
    const joint = rock.boundary < .09
    const moss = noise(u, v, 7, id + 3) > .41
    return { color: joint ? moss ? [75, 95, 54] : [51, 50, 41] : shade(color, (rock.id - .5) * 53),
      height: joint ? .23 : .65, roughness: .91 }
  },
  lattice: ({ u, v, edge, color }) => {
    const rail = Math.min(seam((u + v) * 3), seam((u - v) * 3))
    const opening = edge > .06 && rail > .106
    return { color: shade(color, rail < .048 ? 23 : -12), height: .66, roughness: .68, alpha: Number(!opening) }
  },
  lantern: ({ u, v, id, color }) => {
    const rim = v < .153 || v > .84 || u < .105 || u > .895
    const slat = id !== Block.PaperLantern && (Math.abs(u - .5) < .037 || Math.abs(v - .55) < .021)
    const glow = Math.max(0, 1 - Math.hypot((u - .5) * 1.5, (v - .53) * 1.16))
    const flame = id === Block.QuartzLantern ? [255, 226, 161] as const : [252, 190, 102] as const
    return { color: rim || slat ? shade(color, rim ? -16 : -39) : tint(color, flame, glow),
      height: rim || slat ? .77 : .40, roughness: .53, emission: rim || slat ? 0 : .18 + glow * .63 }
  },
}

export function decorationSurfaces(): Record<number, Surface> {
  const textures: Record<number, Surface> = {}
  for (const { id, color, pattern, top, light } of decorativeBlocks) {
    const base = hexColor(color)
    const surface = (name: DecorationPattern) => {
      const tile = paint((u, v) => {
        const grit = (noise(u, v, 66, id) - .5) * 14 + (noise(u, v, 7, id + 37) - .5) * 22
        return finishes[name]({ u, v, id, color: shade(base, grit), edge: Math.min(u, v, 1 - u, 1 - v) })
      })
      if (name === 'auroraWeave') tile.emissionTint = [98, 238, 202]
      else if (name === 'rimePrism') tile.emissionTint = base
      else if (name === 'graveBrine') tile.emissionTint = [104, 250, 35]
      else if (name === 'amethystVault') tile.emissionTint = [116, 93, 170]
      else if (name === 'mourningSilk' || name === 'skullStone' || name === 'moonIvory') tile.emissionTint = base
      else if (light?.tintSurface) tile.emissionTint = tint(base, [255, 255, 255], .20)
      return tile
    }
    textures[decorativeTile(id)!] = surface(pattern)
    if (top) textures[decorativeTile(id, true)!] = surface(top)
  }
  return textures
}
