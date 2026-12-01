import type { BufferGeometry } from 'three'
import { reshapeGear } from './gear-triangles'
import type { GearFace } from './gear-triangles'

/** Split wide plates so their faces follow the curve around the torso. */
export function divideWideFaces(source: BufferGeometry, maxWidth: number) {
  function split(face: GearFace, remaining: number): GearFace[] {
    const spans = face.map((point, i) => {
      const next = face[(i + 1) % 3]
      return Math.max(Math.abs(point[0] - next[0]), Math.abs(point[1] - next[1]))
    })
    const longest = Math.max(...spans)
    if (!remaining || longest <= maxWidth) return [face]
    const side = spans.indexOf(longest)
    const a = face[side], b = face[(side + 1) % 3], c = face[(side + 2) % 3]
    const middle = a.map((n, k) => (n + b[k]) / 2)
    return [...split([a, middle, c], remaining - 1), ...split([middle, b, c], remaining - 1)]
  }
  return reshapeGear(source, face => split(face, 5))
}
