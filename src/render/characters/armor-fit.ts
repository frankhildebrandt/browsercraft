import { dyes } from '../../characters/catalog'
import type { Gear } from '../../characters/wardrobe'
import type { Vec3 } from '../../world/grid'
import { pixelPattern } from './gear-pattern'
import type { Finish, MeshTemplate, PixelColor, PixelMesh } from './pixel-mesh'

type Outline = readonly (readonly [x: number, y: number])[]
export type ArmorFace = readonly [x: number, y: number, width: number, height: number]

export const plateShape = {
  shield: [[-.27, -.5], [.27, -.5], [.48, -.24], [.5, .27], [.33, .5], [-.33, .5], [-.5, .27], [-.48, -.24]],
  keel: [[0, -.5], [.29, -.31], [.5, .19], [.33, .5], [-.33, .5], [-.5, .19], [-.29, -.31]],
  lame: [[-.41, -.5], [.35, -.5], [.5, -.23], [.47, .39], [.29, .5], [-.43, .5], [-.5, .26]],
  wing: [[-.43, -.5], [.26, -.46], [.49, -.08], [.5, .5], [.03, .32], [-.5, -.1]],
  hex: [[-.36, -.5], [.36, -.5], [.5, 0], [.36, .5], [-.36, .5], [-.5, 0]],
  diamond: [[0, -.5], [.5, 0], [0, .5], [-.5, 0]],
  disc: [[-.19, -.5], [.19, -.5], [.43, -.35], [.5, -.13], [.5, .13], [.43, .35], [.19, .5],
    [-.19, .5], [-.43, .35], [-.5, .13], [-.5, -.13], [-.43, -.35]],
  slab: [[-.44, -.5], [.44, -.5], [.5, -.38], [.5, .38], [.44, .5], [-.44, .5], [-.5, .38], [-.5, -.38]],
  fan: [[-.18, -.5], [.18, -.5], [.5, .20], [.39, .44], [0, .5], [-.39, .44], [-.5, .20]],
  leaf: [[0, -.5], [.38, -.13], [.5, .13], [.33, .37], [0, .5], [-.33, .37], [-.5, .13], [-.38, -.13]],
  spur: [[-.42, -.5], [.19, -.42], [.45, -.14], [.5, .5], [-.35, .14], [-.5, -.12]],
  ridge: [[-.5, -.5], [.47, -.38], [.5, .16], [.16, .5], [-.38, .33], [-.5, .04]],
} as const satisfies Record<string, Outline>

export type PlateShape = keyof typeof plateShape

export interface ArmorPlacement {
  mirror?: number
  facing?: 1 | -1
  finish?: Finish
  heavy?: boolean
}

export const isArmor = (gear: Gear) => gear.piece === 3 || gear.piece === 4

/** Fit a beveled plate to a joint without baking colors or proportions into the piece. */
export class ArmorFit {
  readonly primary: number
  readonly secondary: number
  readonly trim: number
  readonly heavy: boolean
  readonly side: number
  private readonly facing: 1 | -1
  private readonly finish: Finish

  constructor(private readonly mesh: PixelMesh, private readonly gear: Gear,
    private readonly origin: Vec3, private readonly size: Vec3, placement: ArmorPlacement = {}) {
    this.primary = dyes[gear.primary][1]
    this.secondary = dyes[gear.secondary][1]
    this.trim = dyes[gear.trim][1]
    this.heavy = placement.heavy ?? gear.piece === 4
    this.side = placement.mirror ?? 1
    this.facing = placement.facing ?? 1
    // Matte gear is woven or sewn; plain matte is reserved for unworked surfaces like horn or eyes.
    this.finish = placement.finish === 'matte' ? 'cloth' : placement.finish ?? 'metal'
  }

  plate(outline: Outline, [x, y, w, h]: ArmorFace, [back, bevel, front]: Vec3, color: PixelColor, inset = .73) {
    const section = (z: number, scale: number) => {
      const points = outline.map(([px, py]) => this.point(x + px * w * scale, y + py * h * scale, z))
      return this.side * w < 0 ? points.reverse() : points
    }
    const sections = [section(back, .89), section(bevel, 1), section(front, inset)]
    this.mesh.plate(this.facing < 0 ? sections.reverse() : sections, color, this.finish)
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: PixelColor, metal = true) {
    const [sx, sy, sz] = this.size
    this.mesh.box(...this.point(x, y, z), sx * w, sy * h, sz * d, color, metal ? this.finish : 'matte')
  }

  sculpt(template: MeshTemplate, swatches: readonly PixelColor[], smooth = false, finish = this.finish) {
    const [w, h, d] = this.size
    this.mesh.sculpt(template, this.origin, [w * this.side, h, d * this.facing], swatches, finish, smooth)
  }

  inlay([x, y, w, h]: ArmorFace, z: number) {
    const [sx, sy] = this.size
    pixelPattern(this.mesh, this.gear, this.point(x, y, z + .006), sx * w, sy * h, this.facing, this.finish, false)
  }

  rivet(x: number, y: number, z: number, size = .07) {
    this.plate(plateShape.hex, [x, y, size, size], [z - .015, z + .014, z + .044], this.trim)
  }

  private point(x: number, y: number, z: number): Vec3 {
    const [ox, oy, oz] = this.origin, [w, h, d] = this.size
    return [ox + x * w * this.side, oy + y * h, oz + z * d * this.facing]
  }
}
