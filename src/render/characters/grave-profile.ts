import { folkMeshes } from './folk-mesh-data'
import type { HeadShape } from './folk-shapes'
import { shade } from './pixel-mesh'
import type { PixelColor, MeshTemplate } from './pixel-mesh'
import type { FacePoint } from 'slop3.js/geometry/drape'
import { fittedSkull } from './portrait-relief'

export function graveSkin(skin: number) {
  const ash = shade(skin, .87).lerp(shade(0x9c8273, .81), .27)
  return [
    shade(ash, .77).lerp(shade(0x807165, .87), .13),
    ash,
    shade(ash, 1.035),
    shade(ash, 1.03).lerp(shade(0xa98771, .86), .24),
    shade(ash, .82).lerp(shade(0x756557, .80), .13),
  ]
}

export function graveSkull(traits: number): MeshTemplate {
  const template = folkMeshes.graveHead
  const points = template.points.map((value, i) => {
    if (i % 3 !== 2 || value <= .20) return value
    const x = Math.abs(template.points[i - 2]), y = template.points[i - 1]
    const arch = Math.exp(-((x - .326) ** 2 / .119 ** 2 + (y - .474) ** 2 / .104 ** 2))
    const brow = Math.exp(-((x - .228) ** 2 / .146 ** 2 + (y - .658) ** 2 / .063 ** 2))
    return value + (traits - 1) * (.078 * arch + .062 * brow)
  })
  return { ...template, points }
}

export function graveEars({ mesh, width, height, depth, traits, skin, coverEars }: HeadShape) {
  if (coverEars) return
  const palette = graveSkin(skin)
  for (const side of [-1, 1]) {
    mesh.sculpt(folkMeshes.basaltEar, [side * width * .438, height * .451, -depth * .038],
      [side * .074 * (.88 + traits * .12), height * .299, .089],
      [palette[0], palette[1], palette[2], palette[3], shade(palette[0], .75)], 'matte', true, true)
  }
}

export function fitGraveHair(head: HeadShape, cheek: number, crown: number) {
  const { mesh, width, height, depth, hair } = head
  const { template } = fittedSkull([width, height, depth], { chin: 1, jaw: 1, cheek, crown }, folkMeshes.graveHair)
  mesh.sculpt(template, [0, 0, 0], [1, 1, 1], [shade(hair, .76), hair], 'hair', true, true)
}

const scar: readonly (readonly FacePoint[])[] = [
  [[-.366, .435], [-.345, .421], [-.304, .503], [-.319, .510]],
  [[-.270, .643], [-.252, .652], [-.226, .749], [-.241, .750]],
]
const mask: readonly (readonly FacePoint[])[] = [
  [[.103, .499], [.185, .474], [.272, .478], [.314, .513], [.196, .516]],
  [[.272, .478], [.404, .475], [.444, .547], [.402, .596], [.375, .540], [.314, .513]],
  [[.292, .659], [.400, .636], [.432, .667], [.390, .701], [.325, .693]],
]

/** Follow the planes of the bone ridge, leaving the lid and tear corner uncovered. */
export function graveMarkings(head: HeadShape, index: number, dye: PixelColor) {
  const shapes = index === 2 ? scar : index === 7 ? mask : undefined
  if (!shapes) return false
  const { mesh, width, height, skin, surface } = head
  const dark = shade(dye, index === 2 ? .61 : .83).lerp(graveSkin(skin)[0], index === 2 ? .58 : .19)
  for (const side of index === 2 ? [1] : [-1, 1]) {
    for (const shape of shapes) {
      const points = shape.map(([x, y]): FacePoint => [side * width * x, height * y])
      if (side < 0) points.reverse()
      const pigment = surface.drape(points, .00085)
      mesh.sculpt(pigment, [0, 0, 0], [1, 1, 1], [dark])
    }
  }
  return true
}
