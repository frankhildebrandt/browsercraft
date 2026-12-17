import { Float32BufferAttribute, MathUtils } from 'three'
import { folkMeshes } from './folk-mesh-data'
import type { HeadShape } from './folk-shapes'
import type { MeshTemplate } from './pixel-mesh'
import { PixelMesh, shade } from './pixel-mesh'
import { fitFacialRelief } from './portrait-relief'
import { faceSurface } from 'slop3.js/geometry/drape'

const reef = { reptile: false, skull: 'reefSkull', eyeX: .225, eyeY: .569, mouthY: .225, mouthWidth: 1.14,
  noseY: .433, nose: [.96, .89, .84] } as const
const scale = { reptile: true, skull: 'scaleSkull', eyeX: .253, eyeY: .587, mouthY: .224, mouthWidth: 1,
  noseY: .373, nose: [1, 1, 1] } as const
const snouts = [[.338, -.039], [.351, 0], [.371, .013], [.358, -.052], [.343, .058]] as const

export type CoastalProfile = typeof reef | typeof scale

export function coastalProfile(anatomy: HeadShape['anatomy']): CoastalProfile | undefined {
  if (anatomy === 'reef') return reef
  if (anatomy === 'scale') return scale
}

export function coastalSkull(profile: CoastalProfile, form: number, nose: number, traits: number): MeshTemplate {
  const { points, triangles } = folkMeshes[profile.skull]
  if (!profile.reptile) return { points, triangles }
  const length = snouts[nose][1] + (traits - 1) * .106 + [0, -.023, .070, -.033, .019, -.007][form]
  return {
    points: points.map((value, i) => i % 3 === 2
      ? value + length * MathUtils.smoothstep(value, .15, .68) * (1 - MathUtils.smoothstep(points[i - 1], .41, .65))
      : value),
    triangles,
  }
}

export function coastalDetails(head: HeadShape, nose: number) {
  const { mesh, width, height, depth, skin, traits, coverEars, hairStyle, paint, coastal, surface, template, tailoredCover } = head
  if (!coastal || !template) return
  const palette = [shade(skin, .78), skin, shade(skin, 1.15), shade(skin, .93), shade(skin, .28)]
  const sideProfile = faceSurface({
    points: template.points.map((value, i, points) => i % 3 === 0 ? -points[i + 2] : i % 3 === 2 ? points[i - 2] : value),
    triangles: template.triangles,
  }, width * .25)
  const sideFit = (source: MeshTemplate, relief: number): MeshTemplate => ({
    points: source.points.map((value, i, points) => {
      if (i % 3 === 1) return value * height
      if (i % 3 === 2) return value * depth
      return sideProfile.frontAt(-points[i + 2] * depth, points[i + 1] * height) + value * relief
    }),
    triangles: source.triangles,
  })
  if (coastal.reptile) {
    const nostrilY = height * snouts[nose][0]
    const nostril = fitFacialRelief(folkMeshes.scaleNostril, [width * .085, height * .099, .015],
      nostrilY, (x, y) => surface.frontAt(x + width * .17, y))
    const shields = sideFit(folkMeshes.scaleShields, width * (.78 + traits * .22) * (tailoredCover ? .62 : 1))
    const shieldPalette = [shade(skin, .75), shade(skin, 1.07),
      shade(skin, 1.30).lerp(shade(paint, .98), .17)]
    const scutes = fitFacialRelief(folkMeshes.scaleRostral, [width, height, .012], 0, surface.frontAt)
    mesh.sculpt(scutes, [0, 0, 0], [1, 1, 1], palette, 'matte', true, true)
    for (const side of [-1, 1]) {
      mesh.sculpt(nostril, [side * width * .17, 0, 0], [side, 1, 1], palette, 'matte', true, true)
      mesh.sculpt(shields, [0, 0, 0], [side, 1, 1], shieldPalette, 'matte', true, true)
    }
    if (!coverEars) mesh.sculpt(hairStyle ? folkMeshes.scaleNape : folkMeshes.scaleCrest, [0, 0, 0], [width, height, depth * (.59 + traits * .41)],
      [shade(skin, .83), shade(skin, .78).lerp(shade(paint, .72), .42), shade(skin, 1.04).lerp(shade(paint, .83), .52)],
      'matte', true, true)
    return
  }

  if (!tailoredCover) {
    const gills = sideFit(folkMeshes.reefGills, width * (.54 + traits * .46))
    const shell = new PixelMesh()
    for (const side of [-1, 1]) shell.sculpt(gills, [0, 0, 0], [side, 1, 1], palette, 'matte', true)
    const shellMesh = shell.mesh()
    const geometry = shellMesh.geometry
    const position = geometry.attributes.position
    const delta = new Float32Array(position.count * 3)
    const anchors = new Map<string, number>()
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
      const key = `${y}:${z}`
      const anchor = anchors.get(key) ?? sideProfile.frontAt(-z, y)
      anchors.set(key, anchor)
      const edge = MathUtils.smoothstep(Math.abs(x) - anchor, .002, .021)
      delta[i * 3] = Math.sign(x) * .0025 * edge
    }
    geometry.morphTargetsRelative = true
    geometry.morphAttributes.position = [new Float32BufferAttribute(delta, 3)]
    shellMesh.name = 'Kiemendeckel'
    shellMesh.updateMorphTargets()
    head.gillMesh = shellMesh
  }
  if (coverEars) return
  for (const side of [-1, 1]) {
    const rootY = height * .586, rootZ = -depth * .031
    const rootX = sideProfile.frontAt(-rootZ, rootY)
    const membrane = shade(skin, .95).lerp(shade(paint, .86), .52)
    mesh.sculpt(folkMeshes.reefFin, [side * (rootX + .011), rootY, rootZ],
      [side * .142 * traits, height * .48 * (.63 + traits * .37), depth * .31],
      [shade(membrane, .68), membrane, skin, shade(membrane, 1.18)], 'matte', true, true)
  }
}
