import type { MetroVisit, RailPoint } from './network'

interface RingSite { point: RailPoint; axis: 0 | 1; side: -1 | 1 }

/** Each of the two tracks is its own uninterrupted circuit, with opposite driving directions. */
export function ringTracks<T extends RingSite>(corners: RailPoint[], stops: T[], offset = 10) {
  const sites = corners.flatMap((from, edge) => {
    const axis = edge % 2
    const to = corners[(edge + 1) % 4]
    const dir = Math.sign(to[axis] - from[axis])
    return stops.filter(stop => stop.axis === axis && stop.point[1 - axis] === from[1 - axis])
      .sort((a, b) => dir * (a.point[axis] - b.point[axis]))
  })
  if (sites.length < 4) return
  const path: { point: RailPoint; id?: number }[] = []
  for (const [edge, corner] of corners.entries()) {
    path.push({ point: corner })
    for (const [id, site] of sites.entries()) {
      if (site.axis === edge % 2 && site.point[1 - site.axis] === corner[1 - site.axis]) path.push({ point: site.point, id })
    }
  }
  function circuit(returning: boolean) {
    const entries = returning ? path.map(({ point: [x, z], id }) => {
      const site = id === undefined ? undefined : sites[id]
      const dx = site ? (site.axis === 1 ? site.side * offset : 0) : (x === corners[0][0] ? offset : -offset)
      const dz = site ? (site.axis === 0 ? site.side * offset : 0) : (z === corners[0][1] ? offset : -offset)
      return { point: [x + dx, z + dz] as RailPoint, id }
    }).reverse() : path
    const first = entries.findIndex(entry => entry.id !== undefined)
    const ordered = [...entries.slice(first), ...entries.slice(0, first)]
    const track = ordered.map(entry => entry.point)
    track.push(track[0])
    const stops: MetroVisit[] = ordered.flatMap(({ id }, point) => id === undefined ? [] :
      [{ id, point, ...(returning ? { returning: true as const } : {}) }])
    return { track, stops }
  }
  const primary = circuit(false)
  return { sites, points: primary.track, marks: primary.stops.map(stop => stop.point), returnMarks: [], reverse: circuit(true) }
}
