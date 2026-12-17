import { trailKey } from '../graded-trail'
import type { MetroPassageTurn, MetroStop, RailPoint } from './network'
import { LANDING_LENGTH } from './stairs'

const approachLength = 5

/** Follow the built corridor back from each stair, including any detour around another shaft. */
function directionsTo(port: RailPoint, neighbours: Map<RailPoint, RailPoint[]>) {
  const queue = [port], toward = new Map([[port, port]])
  for (const point of queue) {
    for (const next of neighbours.get(point)!) {
      if (toward.has(next)) continue
      toward.set(next, point)
      queue.push(next)
    }
  }
  return toward
}

/** Include the straight approach inside each stair tower, so a turn just outside its door is visible. */
function landing(port: RailPoint, stop: MetroStop): RailPoint[] {
  const axis = stop.axis, dir = Math.sign(stop.shaft[axis * 2] - port[axis])
  return Array.from({ length: LANDING_LENGTH - 1 }, (_, i) => {
    const point: RailPoint = [...port]
    point[axis] += dir * (i + 1)
    return point
  })
}

/** Mark corners and forks from the direction of each clear approach. */
export function passageTurns(cells: RailPoint[], ports: Map<RailPoint, MetroStop | undefined>, level: number) {
  const index = new Map(cells.map(cell => [trailKey(...cell), cell]))
  const landings = new Map<RailPoint, { stop: MetroStop; ahead: RailPoint }>()
  const destinations = new Map<RailPoint, number>()
  for (const [port, stop] of ports) {
    let ahead = index.get(trailKey(...port))
    if (!stop || !ahead) continue
    delete stop.passageExits
    for (const cell of landing(port, stop)) {
      const key = trailKey(...cell), point = index.get(key) ?? cell
      index.set(key, point)
      landings.set(point, { stop, ahead })
      ahead = point
    }
    destinations.set(ahead, stop.line)
  }
  const neighbours = new Map<RailPoint, RailPoint[]>()
  for (const cell of index.values()) {
    const [x, z] = cell
    const adjacent = [trailKey(x - 1, z), trailKey(x + 1, z), trailKey(x, z - 1), trailKey(x, z + 1)]
    neighbours.set(cell, adjacent.map(key => index.get(key)).filter(point => point !== undefined))
  }
  const routes = [...destinations].map(([port, line]) => ({ line, toward: directionsTo(port, neighbours) }))
  const signs: MetroPassageTurn[] = []
  for (const [corner, adjacent] of neighbours) {
    const [x, z] = corner
    if (!adjacent.some(p => p[0] !== x) || !adjacent.some(p => p[1] !== z)) continue
    for (const from of adjacent) {
      const dx = from[0] - x, dz = from[1] - z
      let length = 1
      while (length < approachLength && index.has(trailKey(x + (length + 1) * dx, z + (length + 1) * dz))) length++
      const stair = landings.get(from)
      const leaving = stair?.ahead === corner
      if (!leaving && length < approachLength) continue
      const exits = routes.flatMap(({ line, toward }) => {
        const next = toward.get(corner)
        if (!next || next === corner || next === from) return []
        return [{ line, turn: dz * (next[0] - x) - dx * (next[1] - z) }]
      })
      if (!exits.some(exit => exit.turn !== 0)) continue
      if (leaving) {
        const { stop } = stair
        const choices = stop.passageExits ??= routes.filter(r => r.line !== stop.line).map(({ line }) => ({ line, turn: 0 }))
        for (const choice of choices) choice.turn ||= exits.find(e => e.line === choice.line)?.turn ?? 0
      } else signs.push({ at: [x, level, z], facing: [dx, dz], exits })
    }
  }
  return signs
}
