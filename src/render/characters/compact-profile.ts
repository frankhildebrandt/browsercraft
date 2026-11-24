import { MathUtils } from 'three'
import { folkMeshes } from './folk-mesh-data'
import type { HeadShape } from './folk-shapes'
import { shade } from './pixel-mesh'
import type { MeshTemplate } from './pixel-mesh'
import { fitFacialRelief } from './portrait-relief'

const basalt = { dwarf: true, skull: 'basaltSkull', ear: 'basaltEar', height: .971, eyeX: .224, eyeY: .544,
  noseY: .465, nose: [1.04, .83, .98], mouthY: .223, mouthWidth: 1.16,
  earY: .466, earZ: .012, earSize: [.071, .281, .088] } as const
const funkling = { dwarf: false, skull: 'funklingSkull', ear: 'funklingEar', height: .967, eyeX: .223, eyeY: .554,
  noseY: .468, nose: [.95, .77, .89], mouthY: .222, mouthWidth: 1.12,
  earY: .464, earZ: .059, earSize: [.117, .311, .107] } as const

export type CompactProfile = typeof basalt | typeof funkling

export function compactProfile(anatomy: HeadShape['anatomy']): CompactProfile | undefined {
  if (anatomy === 'dwarf') return basalt
  if (anatomy === 'gnome') return funkling
}

/** The moustache follows each mouth shape, and the chin hair follows the jaw surface. */
export function fitBasaltBeard(head: HeadShape, style: number, color: number, lip: MeshTemplate,
  mouthWidth: number, mouthY: number, mouthHeight: number) {
  const { mesh, width, height, paint, surface } = head
  const palette = [shade(color, .71), color, shade(color, 1.18), shade(color, .86), paint, shade(paint, 1.15)]
  if (style === 2 || style >= 4) {
    const topEdge = new Map<number, number>()
    for (let i = 0; i < lip.points.length; i += 3) {
      const x = lip.points[i]
      topEdge.set(x, Math.max(topEdge.get(x) ?? 0, lip.points[i + 1]))
    }
    const source = folkMeshes.basaltMoustache
    const points = []
    for (let i = 0; i < source.points.length; i += 3) {
      const x = source.points[i] * mouthWidth * 1.27
      const sample = Math.round(MathUtils.clamp(x / mouthWidth, -.5, .5) * 16) / 16
      const y = mouthY + (topEdge.get(sample) ?? 0) * mouthHeight + .0036 + source.points[i + 1] * .032
      points.push(x, y, surface.frontAt(x, y) + source.points[i + 2] * .015 - .0008)
    }
    mesh.sculpt({ points, triangles: source.triangles }, [0, 0, 0], [1, 1, 1], palette, 'matte', true, true)
  }
  if (style >= 3) {
    const fit = (x: number, y: number) => {
      const outside = Math.max(0, height * .045 - y)
      return surface.frontAt(x * (1 - Math.min(.26, outside * 2.6)), y + outside) - outside * .38
    }
    const lower = fitFacialRelief(style === 3 ? folkMeshes.basaltGoatee : folkMeshes.basaltBeard,
      [width * (style === 3 ? .29 : .90), height, style === 4 ? .031 : .024], 0, fit, -.0015)
    mesh.sculpt(lower, [0, 0, 0], [1, 1, 1], palette, 'matte', true, true)
    if (style === 5) for (const side of [-1, 1]) {
      const x = side * width * .129
      const y = height * .046
      mesh.sculpt(folkMeshes.basaltPlait, [x, y, surface.frontAt(x, y) + .009],
        [side * .139, .142, .115], palette, 'matte', true, true)
    }
  }
}
