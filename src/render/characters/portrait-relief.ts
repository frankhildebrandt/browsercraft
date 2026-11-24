import { MathUtils } from 'three'
import type { Vec3 } from '../../world/grid'
import type { HeadShape } from './folk-shapes'
import { shade } from './pixel-mesh'
import type { MeshTemplate, PixelColor } from './pixel-mesh'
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
export function fittedSkull([width, height, depth]: Vec3, shape: SkullWidths, skull: MeshTemplate = portraitMeshes.skull) {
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
export function portraitSkin(skin: PixelColor) {
  return [shade(skin, .87), skin, shade(skin, 1.08), shade(skin, .94), shade(skin, .54)]
}

/** Fit raised Blender geometry onto the actual skin underneath its whole footprint. */
export function fitFacialRelief(template: MeshTemplate, [width, height, depth]: Readonly<Vec3>, y: number,
  frontAt: (x: number, y: number) => number, lift = 0): MeshTemplate {
  const points = []
  for (let i = 0; i < template.points.length; i += 3) {
    const x = template.points[i] * width
    const landmark = y + template.points[i + 1] * height
    points.push(x, landmark, frontAt(x, landmark) + template.points[i + 2] * depth + lift)
  }
  return { points, triangles: template.triangles }
}

export function lipColors(skin: number, bone: boolean) {
  const tone = bone ? skin : 0x97584f
  const lip = shade(skin, .93).lerp(shade(tone, .78), bone ? 0 : .15)
  return [lip, shade(lip, .95), shade(lip, 1.07), skin, shade(skin, bone ? .15 : .43),
    bone ? shade(skin, 1.38) : 0xd4bd9f, shade(skin, 1).lerp(lip, .5)]
}
