import type { MeshTemplate } from './pixel-mesh'

export type FacePoint = readonly [number, number]

function edgeDistance([ax, ay]: FacePoint, [bx, by]: FacePoint, [x, y]: FacePoint) {
  return (bx - ax) * (y - ay) - (by - ay) * (x - ax)
}

/** Intersect a flat design with a single edge of a face facet. */
function clipEdge(points: readonly FacePoint[], a: FacePoint, b: FacePoint) {
  const clipped: FacePoint[] = []
  let previous = points[points.length - 1]
  let distanceBefore = edgeDistance(a, b, previous)
  for (const point of points) {
    const distance = edgeDistance(a, b, point)
    if ((distanceBefore < 0) !== (distance < 0)) {
      const crossing = distanceBefore / (distanceBefore - distance)
      clipped.push([previous[0] + (point[0] - previous[0]) * crossing, previous[1] + (point[1] - previous[1]) * crossing])
    }
    if (distance >= 0) clipped.push(point)
    previous = point
    distanceBefore = distance
  }
  return clipped
}

function visibleFacets({ points, triangles }: MeshTemplate) {
  const facets = []
  for (let i = 0; i < triangles.length; i += 4) {
    const ia = triangles[i] * 3, ib = triangles[i + 1] * 3, ic = triangles[i + 2] * 3
    const a: FacePoint = [points[ia], points[ia + 1]]
    const b: FacePoint = [points[ib], points[ib + 1]]
    const c: FacePoint = [points[ic], points[ic + 1]]
    const area = edgeDistance(a, b, c)
    if (area <= 1e-8) continue
    const depthAt = (p: FacePoint) =>
      (edgeDistance(b, c, p) * points[ia + 2] + edgeDistance(c, a, p) * points[ib + 2]
        + edgeDistance(a, b, p) * points[ic + 2]) / area
    facets.push({ a, b, c, depthAt })
  }
  return facets
}

/** Sample the sculpt and split facial artwork wherever the underlying surface turns. */
export function faceSurface(template: MeshTemplate, fallback: number) {
  const facets = visibleFacets(template)
  return {
    frontAt(x: number, y: number, outside = fallback) {
      const p: FacePoint = [x, y]
      let depth = -Infinity
      for (const { a, b, c, depthAt } of facets) {
        if (edgeDistance(a, b, p) >= -1e-8 && edgeDistance(b, c, p) >= -1e-8 && edgeDistance(c, a, p) >= -1e-8) {
          depth = Math.max(depth, depthAt(p))
        }
      }
      return depth === -Infinity ? outside : depth
    },
    drape(outline: readonly FacePoint[], lift: number): MeshTemplate {
      const points = [], triangles = []
      for (const { a, b, c, depthAt } of facets) {
        let fragment = clipEdge(outline, a, b)
        if (fragment.length < 3) continue
        fragment = clipEdge(fragment, b, c)
        if (fragment.length < 3) continue
        fragment = clipEdge(fragment, c, a)
        if (fragment.length < 3) continue
        const start = points.length / 3
        for (const p of fragment) points.push(...p, depthAt(p) + lift)
        for (let i = 1; i < fragment.length - 1; i++) {
          if (edgeDistance(fragment[0], fragment[i], fragment[i + 1]) > 1e-9) {
            triangles.push(start, start + i, start + i + 1, 0)
          }
        }
      }
      return { points, triangles }
    },
  }
}
