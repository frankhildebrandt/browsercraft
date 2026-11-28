import { dyes } from '../../characters/catalog'
import type { Gear } from '../../characters/wardrobe'
import type { Vec3 } from '../../world/grid'
import { pixelPattern } from './gear-pattern'
import { loft } from './loft'
import type { Ring } from './loft'
import { shade } from './pixel-mesh'
import type { Finish, PixelColor, PixelMesh } from './pixel-mesh'

// Soft base pieces: 1 linen, 2 leather, 5 fur, 6 bast. Pieces 3 and 4 are plate armor.
const softFinishes: Record<number, Finish> = { 1: 'cloth', 2: 'leather', 5: 'hair', 6: 'cloth' }

export const isSoftPiece = (gear: Gear) => gear.piece in softFinishes

/** Dye swatches shared by the fitted soft pieces: shadow, body, highlight, seam and trim. */
export function softSwatches(gear: Gear): PixelColor[] {
  const primary = dyes[gear.primary][1]
  return [shade(primary, .62), primary, shade(primary, 1.15), dyes[gear.secondary][1], dyes[gear.trim][1]]
}

export const finishOf = (gear: Gear) => softFinishes[gear.piece] ?? 'cloth'

/** Soft cloaks and packs reuse the modelled short cape and woven pack with their own dyes. */
export function softBackCut(gear: Gear) {
  if (gear.piece === 1 || gear.piece === 5) return 'shortCape' as const
  if (gear.piece === 2 || gear.piece === 6) return 'wovenPack' as const
}

/** Rings of a tube with rolled hems; `profile` gives the relative radius from bottom (0) to top (1). */
export function hemmedTube(height: number, [rx, rz]: readonly [number, number], profile: (t: number) => number,
  steps = 6, hem = .1): Ring[] {
  const rings: Ring[] = [{ y: -height / 2, radius: [rx * profile(0) * .9, rz * profile(0) * .9], swatch: 4 }]
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const hemmed = t < hem || t > 1 - hem
    rings.push({ y: -height / 2 + t * height, radius: [rx * profile(t), rz * profile(t)], swatch: hemmed ? 4 : 1 })
  }
  rings.push({ y: height / 2, radius: [rx * profile(1) * .9, rz * profile(1) * .9], swatch: 1 })
  return rings
}

/**
 * Wrap a soft cuff around the forearm instead of a box.
 * Linen and bast are wound in staggered bands, leather is a smooth cuff and fur flares at the top.
 */
export function wearCuff(mesh: PixelMesh, gear: Gear, [x, y, z]: Vec3, [w, h, d]: Vec3) {
  const finish = finishOf(gear), swatches = softSwatches(gear)
  const radius = [w * .5, d * .5] as const
  if (gear.piece === 1 || gear.piece === 6) {
    const bands = gear.piece === 6 ? 4 : 3
    for (let i = 0; i < bands; i++) {
      const lean = (i - (bands - 1) / 2) * .012
      const band = hemmedTube(h / bands * 1.1, radius, t => 1 + Math.sin(t * Math.PI) * .05 + i * .015, 4, 0)
      mesh.sculpt(loft(band, 12, 1), [x, y + (i - (bands - 1) / 2) * h / bands, z + lean], [1, 1, 1],
        [swatches[0], i % 2 ? swatches[2] : swatches[1], 0, 0, swatches[3]], finish, true)
    }
  } else {
    const fur = gear.piece === 5
    mesh.sculpt(loft(hemmedTube(h, radius, t => fur ? 1.04 + t * .16 : 1 + t * .05), 12, 1), [x, y, z], [1, 1, 1],
      swatches, finish, true)
  }
  pixelPattern(mesh, gear, [x, y, z + d * .5 + .006], w * .3, h * .6, 1, finish, false)
}

/** The soft glove's cuff closes around the wrist; the glove body is the dyed hand itself. */
export function wearGloveCuff(mesh: PixelMesh, gear: Gear, _position: Vec3, [w, , d]: Vec3) {
  const swatches = softSwatches(gear)
  const radius = [w * .44, d * .5] as const
  mesh.sculpt(loft(hemmedTube(.034, radius, t => 1 + t * .12, 3, .25), 12), [0, -.004, 0], [1, 1, 1],
    swatches, finishOf(gear), true)
}
