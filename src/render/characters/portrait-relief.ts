import { MathUtils } from 'three'
import type { Vec3 } from '../../world/grid'
import type { HeadShape } from './folk-shapes'
import { shade } from './pixel-mesh'
import type { PixelColor } from './pixel-mesh'
import { portraitMeshes } from './portrait-mesh-data'
import { faceSurface } from './portrait-surface'
import type { FacePoint } from './portrait-surface'

interface SkullWidths {
  chin: number
  jaw: number
  cheek: number
  crown: number
}

const rect: readonly FacePoint[] = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]

/** Fit the jaw and crown independently while preserving the Blender face planes. */
export function fittedSkull([width, height, depth]: Vec3, shape: SkullWidths) {
  const { skull } = portraitMeshes
  const points = []
  for (let i = 0; i < skull.points.length; i += 3) {
    const [x, y, z] = skull.points.slice(i, i + 3)
    const cheek = MathUtils.smoothstep(y, .16, .48)
    const crown = MathUtils.smoothstep(y, .68, .91)
    const chin = MathUtils.lerp(.77 + shape.chin * .23, 1, MathUtils.smoothstep(y, .02, .16))
    const span = MathUtils.lerp(MathUtils.lerp(shape.jaw, shape.cheek, cheek), shape.crown, crown) * chin
    points.push(x * span * width, y * height, z * depth)
  }
  const template = { points, triangles: skull.triangles }
  return { template, surface: faceSurface(template, depth * .18) }
}

/** Project brows, eyes or paint onto the depth of the actual sculpt. */
export function faceDecal(head: HeadShape, x: number, y: number, width: number, height: number,
  color: PixelColor, lift = .002, outline: readonly FacePoint[] = rect) {
  const mark = head.surface.drape(outline.map(([u, v]) => [x + u * width, y + v * height]), lift)
  head.mesh.sculpt(mark, [0, 0, 0], [1, 1, 1], [color])
}

/** Apply the skin dye to light-facing and recess planes. */
export function portraitSkin(skin: number) {
  return [shade(skin, .76), skin, shade(skin, 1.13), shade(skin, .90)]
}
