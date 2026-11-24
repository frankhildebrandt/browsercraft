import type { Vec3 } from '../../world/grid'
import { boxFaces, type Box } from '../geometry'
import type { ArchitectureForm } from './architecture-form'

type Axis = 0 | 2
type Section = { readonly axis: Axis; readonly quarter: number; readonly rise: number }

const sections: Section[] = [{ axis: 0, quarter: 2, rise: 0 }]
for (const axis of [0, 2] as const) for (let quarter = 0; quarter < 4; quarter++) for (let rise = -6; rise <= 6; rise++) {
  if (axis !== 0 || quarter !== 2 || rise) sections.push({ axis, quarter, rise })
}

const key = (axis: Axis, quarter: number, rise: number) => axis * 64 + quarter * 13 + rise + 6
const offsets = new Map(sections.map(({ axis, quarter, rise }, i) => [key(axis, quarter, rise), i]))

/** Select the straight or sloping segment whose endpoints match the neighbouring cells. */
export function cableState(axis: Axis, first: number, last: number) {
  const y = Math.floor(first / 4)
  const quarter = first - y * 4
  const rise = Math.max(-6, Math.min(6, last - first))
  return { y, offset: offsets.get(key(axis, quarter, rise))! }
}

function geometry({ axis, quarter, rise }: Section, radius: number) {
  const half = quarter / 4, slope = rise / 4
  const point = ([x, y, z]: Vec3): Vec3 => {
    const height = half + x * slope + (y ? radius : -radius)
    const width = .5 + (z ? radius : -radius)
    return axis === 0 ? [x, height, width] : [1 - width, height, x]
  }
  const faces = boxFaces.map(face => {
    const [x, y, z] = face.normal
    const normal: Vec3 = axis === 0 ? [4 * x - rise * y, 4 * y, 4 * z] : [-4 * z, 4 * y, 4 * x - rise * y]
    return { ...face, normal, vertices: face.vertices.map(point) }
  })
  const boxes: Box[] = Array.from({ length: 4 }, (_, i) => {
    const start = i / 4, end = (i + 1) / 4
    const low = half + Math.min(start * slope, end * slope) - radius
    const high = half + Math.max(start * slope, end * slope) + radius
    return axis === 0 ? [[start, low, .5 - radius], [end, high, .5 + radius]]
      : [[.5 - radius, low, start], [.5 + radius, high, end]]
  })
  return { faces, boxes }
}

export function bridgeCable(radius: number): ArchitectureForm {
  const states = sections.map(section => geometry(section, radius))
  return {
    kind: 'bridge', states: states.length, output: 3, suffix: 'tragseil',
    boxes: ({ direction }) => states[direction].boxes,
    faces: ({ direction }) => states[direction].faces,
    placement: facing => offsets.get(key(facing % 2 ? 0 : 2, 2, 0))!,
  }
}

export function bridgeHanger(radius: number): ArchitectureForm {
  const parts: Box[] = [
    [[.5 - radius, 0, .5 - radius], [.5 + radius, 1, .5 + radius]],
    [[.44, .12, .44], [.56, .20, .56]],
  ]
  return { kind: 'bridge', states: 1, output: 4, suffix: 'abhängung', boxes: () => parts }
}

const tipHeights = [8, ...Array.from({ length: 20 }, (_, i) => i + 1).filter(units => units !== 8)]

export function hangerTipState(height: number) {
  return tipHeights.indexOf(Math.max(1, Math.min(20, Math.round(height * 8))))
}

export function bridgeHangerTip(radius: number): ArchitectureForm {
  const tips = tipHeights.map((units): readonly Box[] => [
    [[.5 - radius, 0, .5 - radius], [.5 + radius, units / 8, .5 + radius]],
  ])
  return { kind: 'bridge', states: tips.length, output: 4, suffix: 'seilklemme', boxes: ({ direction }) => tips[direction] }
}
