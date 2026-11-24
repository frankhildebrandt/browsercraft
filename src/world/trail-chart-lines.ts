import { trailKey } from './graded-trail'
import type { Vec3 } from './grid'

interface Vertex {
  readonly at: Vec3
  readonly links: Set<Vertex>
  readonly visited: Set<Vertex>
}

/** Trace each projected trail edge once and end a line at every fork. */
export function trailChartLines(paths: readonly (readonly Vec3[])[]) {
  const vertices = new Map<number, Vertex>()
  const vertex = (at: Vec3) => {
    const key = trailKey(at[0], at[2])
    const known = vertices.get(key)
    if (known) return known
    const next: Vertex = { at, links: new Set(), visited: new Set() }
    vertices.set(key, next)
    return next
  }
  for (const path of paths) for (let i = 1; i < path.length; i++) {
    const a = vertex(path[i - 1]), b = vertex(path[i])
    if (a === b) continue
    a.links.add(b)
    b.links.add(a)
  }

  const lines: Vec3[][] = []
  const trace = (start: Vertex) => {
    for (const edge of start.links) {
      if (start.visited.has(edge)) continue
      const line = [start.at]
      let from = start, to = edge
      while (!from.visited.has(to)) {
        from.visited.add(to)
        to.visited.add(from)
        line.push(to.at)
        if (to.links.size !== 2) break
        const onward = [...to.links].find(link => link !== from)!
        from = to
        to = onward
      }
      lines.push(line)
    }
  }
  for (const start of vertices.values()) if (start.links.size !== 2) trace(start)
  for (const start of vertices.values()) trace(start)
  return lines
}
