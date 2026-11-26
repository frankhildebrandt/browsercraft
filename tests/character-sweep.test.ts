import { expect, test } from 'vitest'
import { Vector3 } from 'three'
import { loft } from '../src/render/characters/loft'
import { sweep } from '../src/render/characters/sweep'
import type { MeshTemplate } from '../src/render/characters/pixel-mesh'

/** Every face of a closed convex shape points away from its center. */
function facesOutward({ points, triangles }: MeshTemplate, center: Vector3) {
  const at = (i: number) => new Vector3(points[i * 3], points[i * 3 + 1], points[i * 3 + 2])
  for (let i = 0; i < triangles.length; i += 4) {
    const a = at(triangles[i]), b = at(triangles[i + 1]), c = at(triangles[i + 2])
    const normal = b.clone().sub(a).cross(c.clone().sub(a))
    if (normal.lengthSq() < 1e-12) continue
    const middle = a.add(b).add(c).divideScalar(3)
    if (normal.dot(middle.sub(center)) <= 0) return false
  }
  return true
}

test('lofted rings and swept strands face outward', () => {
  expect(facesOutward(loft([{ y: -1, radius: [1, 1] }, { y: 1, radius: [1, 1] }], 12), new Vector3())).toBe(true)
  const strand = sweep([
    { center: [0, -1, 0], facing: [0, 0, 1], width: .4, thickness: .2 },
    { center: [0, 0, 0], facing: [0, 0, 1], width: .4, thickness: .2 },
    { center: [0, 1, 0], facing: [0, 0, 1], width: .4, thickness: .2 },
  ], 10)
  expect(facesOutward(strand, new Vector3())).toBe(true)
})
