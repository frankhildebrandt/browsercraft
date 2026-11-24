import { MathUtils } from 'three'
import { folkMeshes } from './folk-mesh-data'
import type { HeadShape } from './folk-shapes'
import { shade } from './pixel-mesh'
import type { MeshTemplate } from './pixel-mesh'
import { fitFacialRelief, portraitSkin } from './portrait-relief'
import { portraitMeshes } from './portrait-mesh-data'

const hornForms = {
  upper: { mesh: 'starHornUpper', root: [.232, .859, .387] },
  lower: { mesh: 'starHornLower', root: [.322, .824, .299] },
  ram: { mesh: 'thornHorn', root: [.246, .892, .113] },
} as const

function hornShape(head: HeadShape, kind: keyof typeof hornForms): MeshTemplate {
  const { root, mesh } = hornForms[kind]
  const template = folkMeshes[mesh]
  const spread = .53 + .47 * head.traits
  const rise = .47 + .53 * head.traits
  const cover = head.tailoredCover
  const scales = [spread, rise, spread]
  const points = template.points.map((value, i) => {
    const axis = i % 3
    const joint = root[axis]
    const start = i - axis
    const above = MathUtils.smoothstep(template.points[start + 1], .87, 1.14)
    const shape = joint + (value - joint) * scales[axis]
    if (cover && kind !== 'ram') {
      // Both roots share the front crown opening. The tips keep their sweep.
      if (axis === 0) return shape + .055 * (1 - above)
      if (axis === 2) return shape - .080 * (1 - above)
    }
    return shape
  })
  return { ...template, points }
}

function hornPalette(skin: number, star: boolean) {
  const base = shade(star ? 0x9b8270 : 0xa77c52, .9).lerp(shade(skin, .8), star ? .15 : .12)
  return [shade(skin, .64).lerp(shade(base, .68), .57), base, shade(base, 1.24), shade(base, 1.19)]
}

export function hornfolkDetails(head: HeadShape) {
  const { mesh, width, height, depth, skin, traits, coverEars, anatomy } = head
  const star = anatomy === 'star'
  const hornColors = hornPalette(skin, star)
  const earColors = portraitSkin(skin)
  const horns = star ? [hornShape(head, 'upper'), hornShape(head, 'lower')] : [hornShape(head, 'ram')]
  for (const side of [-1, 1]) {
    for (const shape of horns) mesh.sculpt(shape, [0, 0, 0], [side * width, height, depth],
      hornColors, 'matte', true, true)
    if (!coverEars) {
      mesh.sculpt(star ? folkMeshes.basaltEar : folkMeshes.thornEar,
        [side * width * (star ? .416 : .404), height * (star ? .468 : .464), depth * (star ? .018 : -.064)],
        [side * width * (star ? .165 : .320) * traits, height * (star ? .325 : .32), depth * (star ? .278 : .343)],
        [earColors[0], earColors[1], earColors[2], shade(skin, .71), shade(skin, .51)], 'matte', true, true)
    }
    if (star) {
      const x = width * .153 * side, y = height * .040
      const z = head.surface.frontAt(x, y) - depth * .010
      mesh.sculpt(folkMeshes.starChinSpur, [x, y, z], [side * width * traits * .74, height * (.62 + .11 * traits), depth * .60],
        [shade(skin, .88), shade(skin, .95), shade(skin, 1.23), shade(skin, 1.04)], 'matte', true, true)
    }
  }
}

export function fitHornfolkHair(head: HeadShape, crown: number) {
  const { mesh, width, height, depth, hair, anatomy, hairStyle } = head
  const full = hairStyle === 5
  const colors = [shade(hair, .62), shade(hair, .98), shade(hair, 1.21), shade(hair, .83)]
  const base = portraitMeshes.partedScalp
  const points = base.points.map((value, i) => {
    const axis = i % 3
    if (axis === 1) {
      const x = Math.abs(base.points[i - 1]), front = MathUtils.smoothstep(base.points[i + 1], .27, .50)
      return value + front * (1 - MathUtils.smoothstep(value, .85, 1.01))
        * (.028 + .052 * MathUtils.smoothstep(x, .075, .36))
    }
    if (axis === 0) return value
    const x = Math.abs(base.points[i - 2])
    const y = base.points[i - 1]
    const wedge = MathUtils.smoothstep(x, .15, .32) * (1 - MathUtils.smoothstep(y, .90, 1.02))
    return value - MathUtils.smoothstep(value, .25, .47) * (.032 + wedge * (anatomy === 'star' ? .29 : .15))
  })
  const span = width * MathUtils.clamp(crown, .91, 1.075)
  mesh.sculpt({ ...base, points }, [0, -.008, -.015], [span, height, depth], colors, 'matte', true, true)
  // On the long ram cut, locks curve down behind the ears and leave the concha exposed.
  mesh.sculpt(full ? folkMeshes.hornWaveFull : folkMeshes.hornWavePart, [0, 0, 0],
    [span, height, depth], colors, 'matte', true, true)
}

export function fitThornGoatee(head: HeadShape, color: number) {
  const { mesh, width, height, surface } = head
  const shape = fitFacialRelief(folkMeshes.basaltGoatee, [width * .39, height * .61, .009],
    height * .017, surface.frontAt, .0018)
  mesh.sculpt(shape, [0, 0, 0], [1, 1, 1], [shade(color, .58), shade(color, .94), shade(color, 1.16)], 'matte', true, true)
}
