import type { Gear } from '../../characters/wardrobe'
import type { Vec3 } from '../../world/grid'
import { finishOf, hemmedTube, softSwatches } from './fitted-wear'
import { pixelPattern } from './gear-pattern'
import { loft } from './loft'
import type { Ring } from './loft'
import { shade } from './pixel-mesh'
import type { PixelColor, PixelMesh } from './pixel-mesh'
import { wardrobeMeshes } from './wardrobe-mesh-data'

/** Base tunic offsets relative to the chest slot frame, so armor and cloth share one silhouette. */
export const tunicFit = (position: Vec3, [w, h, d]: Vec3): [Vec3, Vec3] =>
  [[position[0], position[1] - .005, position[2] - .002], [w, h * 1.048, d - .022]]

/**
 * Dress the chest slot in the fitted tunic form with the piece's dyes and a few cut details:
 * a wrapped front for linen, a laced opening for leather, a fur collar and hem, or crossed bast straps.
 */
export function wearTunic(mesh: PixelMesh, gear: Gear, position: Vec3, dimensions: Vec3) {
  const [[x, y, z], [w, h, d]] = tunicFit(position, dimensions)
  const finish = finishOf(gear), [dark, body, light, seam, trim] = softSwatches(gear)
  mesh.sculpt(wardrobeMeshes.tunic, [x, y, z], [w, h, d], [dark, body, light, shade(body, .8)], finish)
  const front = z + d * .5
  const hem = (height: number, color: PixelColor, scale = 1.04, finishOverride = finish) =>
    mesh.sculpt(loft(hemmedTube(.035, [w * .5 * scale, d * .5 * scale], () => 1, 2, 0), 12), [x, y - h * .5 + height, z],
      [1, 1, 1], [color, color, color, color, color], finishOverride, true)
  if (gear.piece === 1) {
    // A diagonal overlap from the right shoulder to the left hip.
    const band = (depth: number): Vec3[] => [
      [x - w * .25, y - h * .34, depth], [x - w * .15, y - h * .34, depth],
      [x + w * .25, y + h * .4, depth], [x + w * .15, y + h * .4, depth],
    ]
    mesh.plate([band(front - .004), band(front + .007)], trim, 'cloth')
    hem(.02, seam)
  } else if (gear.piece === 2) {
    mesh.box(x, y + h * .05, front + .003, w * .05, h * .86, .01, shade(body, .55), 'leather')
    for (let i = 0; i < 4; i++) mesh.box(x, y + h * (.32 - i * .17), front + .008, w * .16, .012, .008, trim, 'cloth')
    hem(.02, shade(body, .7))
  } else if (gear.piece === 5) {
    hem(.03, trim, 1.1, 'hair')
    mesh.sculpt(loft(hemmedTube(.06, [w * .3, d * .42], t => 1 + t * .25, 2, 0), 12), [x, y + h * .48, z - .01],
      [1, 1, 1], [trim, trim, trim, trim, trim], 'hair', true)
  } else {
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
      const t = i / 4
      mesh.box(x + side * w * (.3 - t * .6), y + h * (.36 - t * .7), front + .006, w * .07, h * .07, .01, seam, 'cloth')
    }
  }
  pixelPattern(mesh, gear, [x - w * .16, y - h * .22, front + .009], w * .22, h * .24, 1, finish, false)
}

/** Rounded upper arm from the shoulder ball to the elbow, in arm-joint space. */
export function upperArmRings(size: number): Ring[] {
  const r = (x: number, z: number) => [x * size, z * size] as const
  return [
    { y: -.238, radius: r(0, 0) },
    { y: -.232, radius: r(.040, .044) },
    { y: -.205, radius: r(.052, .056) },
    { y: -.12, radius: r(.060, .062) },
    { y: -.045, radius: r(.070, .072) },
    { y: .005, radius: r(.074, .078) },
    { y: .04, radius: r(.060, .064) },
    { y: .058, radius: r(0, 0) },
  ]
}

export function wearUpperArm(mesh: PixelMesh, size: number, skin: PixelColor) {
  mesh.sculpt(loft(upperArmRings(size), 10), [0, 0, 0], [1, 1, 1], [skin], 'skin', true)
}

/** A short sleeve over the shoulder ball, slightly wider than the arm and hemmed at its edge. */
export function wearShortSleeve(mesh: PixelMesh, gear: Gear, size: number, length = .15) {
  const [dark, body, light, seam] = softSwatches(gear)
  const rings: Ring[] = [
    { y: -length, radius: [.076 * size, .079 * size], swatch: 4 },
    { y: -length + .018, radius: [.078 * size, .081 * size], swatch: 1 },
    { y: -.05, radius: [.081 * size, .084 * size], swatch: 1 },
    { y: .006, radius: [.083 * size, .087 * size], swatch: 1 },
    { y: .045, radius: [.068 * size, .072 * size], swatch: 1 },
    { y: .066, radius: [0, 0] },
  ]
  mesh.sculpt(loft(rings, 12), [0, 0, 0], [1, 1, 1], [dark, body, light, seam, shade(body, .72)], finishOf(gear), true)
}

/** A belt or sash ring around the waist with a front buckle or knot. */
export function wearBelt(mesh: PixelMesh, gear: Gear, [x, y, z]: Vec3, [w, h, d]: Vec3) {
  const finish = finishOf(gear), [dark, body, light, seam, trim] = softSwatches(gear)
  const height = gear.piece === 1 ? h * .85 : h * .55
  mesh.sculpt(loft(hemmedTube(height, [w * .5, d * .5], t => 1 + Math.sin(t * Math.PI) * .03, 3, .2), 14), [x, y, z],
    [1, 1, 1], [dark, body, light, seam, shade(body, .78)], finish, true)
  const front = z + d * .5
  if (gear.piece === 1) {
    // A knotted sash with two hanging ends on the left hip.
    mesh.box(x - w * .22, y, front + .006, .05, height * .9, .022, shade(body, 1.1), 'cloth')
    mesh.box(x - w * .25, y - height * .9, front + .002, .035, height * 1.2, .012, body, 'cloth')
    mesh.box(x - w * .19, y - height * .8, front + .002, .03, height, .012, shade(body, .86), 'cloth')
  } else {
    mesh.box(x, y, front + .007, w * .12, height * 1.05, .016, trim, 'metal')
    mesh.box(x, y, front + .013, w * .07, height * .55, .008, shade(body, .5), finish)
  }
  if (gear.piece === 2) mesh.box(x + w * .36, y - height * .9, z + d * .32, w * .2, h * 1.1, d * .22, shade(body, .9), 'leather')
}
