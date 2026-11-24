import { trailKey, type GradedTrail, type TrailGround } from './graded-trail'
import { sameCell, type Vec3 } from './grid'
import type { AccessRoute } from './trail-network'
import { trailDirection, type TrailDirection, type TrailSigns } from './trail-signs'

interface MarkedAscent {
  readonly name?: string
  readonly ascent: readonly Vec3[]
  readonly hutApproach: readonly Vec3[]
  readonly dockApproach?: readonly Vec3[]
  readonly grade?: GradedTrail
}

/** Put destination signs at the harbour, forks and both ends of a ridge traverse. */
export function markTrailNetwork(signs: TrailSigns, ground: TrailGround, trails: readonly MarkedAscent[],
  access: readonly AccessRoute[], extended: boolean, reservedHub?: Vec3, shared = false) {
  const junctions = new Map<number, { at: Vec3; directions: TrailDirection[]; harbor?: TrailDirection }>()
  let primary: readonly Vec3[] | undefined
  const add = (path: readonly Vec3[], name: string, distanceBeyond: number) => {
    primary ??= path
    for (let i = 0; i < path.length - 1; i++) {
      const at = path[i]
      const id = trailKey(at[0], at[2])
      const direction = trailDirection(name, at, path[i + 1], path.length - i - 1 + distanceBeyond)
      const junction = junctions.get(id)
      if (junction) junction.directions.push(direction)
      else junctions.set(id, { at, directions: [direction],
        harbor: shared && i ? trailDirection('Bootssteg', at, path[i - 1], i) : undefined })
    }
  }

  for (const [index, trail] of trails.entries()) {
    const path = extended ? [...trail.dockApproach!, ...trail.ascent.slice(1)] : trail.dockApproach!
    const name = trail.name ?? (trails.length > 1 ? `Gipfel ${index + 1}` : 'Gipfel')
    add(path, name, extended ? 0 : trail.ascent.length - 1)
    const fork = trail.hutApproach[0]
    const axis = trail.grade!.axis
    const along = trail.ascent.findIndex(at => at[axis] === fork[axis])
    signs.mark(fork, [
      trailDirection('Almhütte', fork, trail.hutApproach[1], trail.hutApproach.length - 1),
      trailDirection(name, fork, trail.ascent[along + 1], trail.ascent.length - along - 1),
    ], ground)
  }
  for (const route of access) {
    if (route.kind !== 'ridge') add(route.path, route.name, 0)
    else {
      markTraverse(signs, ground, route.path, route.cells.map(cell => cell.at), route.name, route.from!)
      markTraverse(signs, ground, [...route.path].reverse(), route.cells.map(cell => cell.at).reverse(), route.from!, route.name)
    }
    if (route.kind === 'lookout') {
      const end = route.path.at(-1)!
      signs.mark(end, [trailDirection('Bootssteg', end, route.path.at(-2)!, route.path.length - 1)], ground)
    }
  }
  if (!primary) return
  const [x, y, z] = primary[0]
  const dockDirections = junctions.get(trailKey(x, z))?.directions
  if (reservedHub && dockDirections) signs.post(reservedHub, y, dockDirections)
  else for (const at of primary.slice(0, 10)) {
    const hints = junctions.get(trailKey(at[0], at[2]))?.directions
    if (hints && signs.mark(at, hints, ground)) break
  }
  for (const { at, directions, harbor } of junctions.values()) {
    if (sameCell(at, primary[0])) continue
    const first = directions[0]
    if (directions.some(direction => direction.dx !== first.dx || direction.dz !== first.dz)) {
      signs.mark(at, harbor ? [...directions, harbor] : directions, ground)
    }
  }
}

function markTraverse(signs: TrailSigns, ground: TrailGround, path: readonly Vec3[], segment: readonly Vec3[],
  destination: string, local: string) {
  const junction = path.findIndex(at => sameCell(at, segment[0]))
  for (const [i, at] of segment.slice(0, 4).entries()) {
    const hints = [trailDirection(destination, at, segment[i + 1], path.length - junction - i - 1)]
    const back = i ? segment[i - 1] : path[junction - 1]
    if (back) hints.push(trailDirection(local, at, back, junction + i))
    if (signs.mark(at, hints, ground)) break
  }
}
