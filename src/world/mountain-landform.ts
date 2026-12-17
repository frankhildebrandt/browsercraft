import { ALPINE_TERRAIN_LIMIT, peakSite } from './alpine-relief'
import { Block } from './block-ids'
import { rockTerraces, smoothRelief } from 'slop3.js/terrain/relief'
import type { IslandShape } from 'slop3.js/terrain/islands'
import type { MountainBiome } from './mountain-biomes'
import type { MountainPoint } from 'slop3.js/terrain/ridge'
import { coastalSummits, summitNear } from './mountain-summit'
import { hashAt, noise } from './noise'
import { WATERLINE } from './ocean'

function summitSite(outline: IslandShape, angle: number, reserved?: (x: number, z: number) => boolean) {
  const site = (direction: number) => peakSite(outline, outline.point(Math.cos(direction) * .57, Math.sin(direction) * .57))
  const first = site(angle)
  if (!reserved?.(...first)) return first
  for (const offset of [Math.PI / 6, -Math.PI / 6, Math.PI / 3, -Math.PI / 3, Math.PI / 2, -Math.PI / 2, Math.PI]) {
    const alternative = site(angle + offset)
    if (!reserved(...alternative) && outline.inlandDistance(...alternative) >= 24) return alternative
  }
  return first
}

/** Compose different mountain profiles with the surrounding island's existing terrain. */
export class MountainLandform {
  readonly origin: MountainPoint
  private readonly angle: number
  private readonly stretch: number
  private readonly rise: number
  private readonly radius: number
  private readonly inlandX: number
  private readonly inlandZ: number

  constructor(readonly kind: MountainBiome, private readonly seed: number, outline: IslandShape,
    reserved?: (x: number, z: number) => boolean) {
    const choose = (slot: number) => hashAt(slot, 1639, 0, seed)
    this.angle = choose(0) * Math.PI * 2
    this.stretch = Math.sqrt(outline.scale)
    this.origin = summitSite(outline, this.angle, reserved)
    const offset = Math.hypot(...this.origin) || 1
    this.inlandX = -this.origin[0] / offset
    this.inlandZ = -this.origin[1] / offset
    const height = outline.scale <= 8 ? 112 + (outline.scale - 1) * 42
      : 406 + 440 * (1 - Math.exp(-.08 * (outline.scale - 8)))
    this.rise = height * (.8 + choose(1) * .34)
    this.radius = (35 + choose(2) * 13) * this.stretch
  }

  summits(outline: IslandShape, ground: (x: number, z: number) => number) {
    return this.kind === 'kreidebruch' ? coastalSummits(outline, ground) : [summitNear(this.origin, this.radius, ground)]
  }

  height(base: number, x: number, z: number, coast: number) {
    if (coast <= 4 || Math.hypot(x, z) <= 16) return base
    const dx = x - this.origin[0], dz = z - this.origin[1]
    const along = dx * this.inlandX + dz * this.inlandZ
    const shoulder = 1 + smoothRelief(0, this.radius, along) * Math.min(2.4, this.rise / (this.radius * 2))
    const u = (dx - along * this.inlandX * (1 - 1 / shoulder)) / this.radius
    const v = (dz - along * this.inlandZ * (1 - 1 / shoulder)) / this.radius
    const radius = Math.hypot(u, v)
    const grain = noise(x / 17, z / 17, this.seed + 1641)
    let rise: number
    switch (this.kind) {
      case 'koenigsgipfel': {
        const azimuth = Math.atan2(v, u)
        const spokes = 1 + .16 * Math.cos(5 * azimuth + this.angle) + .08 * Math.sin(8 * azimuth)
        rise = this.rise * Math.max(0, 1 - radius * spokes) ** 1.18 + 11 * smoothRelief(.25, .75, grain) * (1 - smoothRelief(.6, 1.4, radius))
        break
      }
      case 'kreidebruch': {
        const sector = Math.atan2(z, x) + this.angle
        const bands = Math.cos(sector * 2) * .63 + Math.sin(sector * 5) * .37
        const wall = 21 + this.rise * .48 * smoothRelief(-.24, .64, bands)
        const crest = 13 + grain * 4
        const inland = Math.max(36 * this.stretch, wall * 1.65)
        rise = wall * smoothRelief(crest - 6, crest, coast) * (1 - smoothRelief(crest, crest + inland, coast))
        break
      }
      case 'tafelkrone': {
        const plateau = Math.hypot(u * .83, v * 1.20) + (grain - .5) * .12
        const gorge = Math.abs(u + Math.sin(v * 3.2 + this.angle) * .27)
        const ramp = this.rise * .58 * (1 - smoothRelief(.48, .78, plateau)) + this.rise * .22 * (1 - smoothRelief(.76, 1.32, plateau))
        rise = rockTerraces(ramp * (.64 + .36 * smoothRelief(.045, .20, gorge)), 9 + this.stretch * 2)
        break
      }
    }
    const inland = this.kind === 'kreidebruch' ? 1 : smoothRelief(7, 25, coast)
    return Math.min(ALPINE_TERRAIN_LIMIT, base + rise * inland * smoothRelief(16, 34, Math.hypot(x, z)))
  }

  rock(x: number, z: number, height: number) {
    if (height < WATERLINE + 13) return
    if (this.kind === 'kreidebruch') return Block.Chalk
    if (this.kind === 'tafelkrone') return (Math.floor(height / 9) % 3) === 0 ? Block.RedClay : Block.Sandstone
    const snowline = 69 + this.rise * .36 + noise(x / 38, z / 40, this.seed + 1653) * 16
    return height >= snowline ? Block.Snow : height > WATERLINE + 37 ? Block.Granite : undefined
  }
}
