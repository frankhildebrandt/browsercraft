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
  access: readonly AccessRoute[], extended: boolean, reservedHub?: Vec3, shared = false, alpine = false) {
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
    if (route.kind !== 'ridge') {
      if (!route.local) add(route.path, route.name, 0)
    } else {
      markTraverse(signs, ground, route.path, route.cells.map(cell => cell.at), route.name, route.from!, !!route.footpath)
      markTraverse(signs, ground, [...route.path].reverse(), route.cells.map(cell => cell.at).reverse(), route.from!, route.name, !!route.footpath)
    }
    if (route.kind === 'lookout' && !route.footpath) {
      const end = route.path.at(-1)!
      signs.mark(end, [trailDirection('Bootssteg', end, route.path.at(-2)!, route.path.length - 1)], ground)
    }
  }
  if (!primary) {
    markNarrowRoutes(signs, ground, access, alpine)
    return
  }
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
  markNarrowRoutes(signs, ground, access, alpine)
}

function markNarrowRoutes(signs: TrailSigns, ground: TrailGround, access: readonly AccessRoute[], alpine: boolean) {
  for (const route of access) {
    if (route.bridge) markBridge(signs, ground, route.bridge, route.name, !alpine)
    if (route.caveOpening) {
      const end = route.path.at(-1)!
      signs.mark(end, [trailDirection(route.name, end, route.caveOpening, 5, 'Höhleneingang')], ground)
    }
    if (route.kind === 'metro') markMetroTrail(signs, ground, route)
    if (route.footpath && route.kind !== 'ridge') markFootpathEntry(signs, ground, route, alpine)
  }
}

function markMetroTrail(signs: TrailSigns, ground: TrailGround, { local, name, path }: AccessRoute) {
  if (local) {
    for (const [i, at] of path.slice(0, Math.min(6, path.length - 1)).entries()) {
      if (signs.mark(at, [trailDirection(name, at, path[i + 1], path.length - i - 1)], ground)) break
    }
  }
  for (let i = path.length - 2; i >= Math.max(1, path.length - 6); i--) {
    const directions = [trailDirection(name, path[i], path[i + 1], path.length - i - 1),
      trailDirection(local ? 'Inselweg' : 'Bootssteg', path[i], path[i - 1], i)]
    if (signs.mark(path[i], directions, ground)) break
  }
}

function markBridge(signs: TrailSigns, ground: TrailGround, [from, to]: NonNullable<AccessRoute['bridge']>, name: string, regional: boolean) {
  const across = Math.abs(from[0] - to[0]) + Math.abs(from[2] - to[2])
  const toward = (from: Vec3, to: Vec3): Vec3 =>
    [from[0] + Math.sign(to[0] - from[0]), from[1], from[2] + Math.sign(to[2] - from[2])]
  signs.mark(from, [trailDirection(name, from, toward(from, to), across)], ground, regional)
  signs.mark(to, [trailDirection(name, to, toward(to, from), across)], ground, regional)
}

/** Sign the entry once so a single track does not acquire a row of identical pointers. */
function markFootpathEntry(signs: TrailSigns, ground: TrailGround, route: AccessRoute, alpine: boolean) {
  const { cells } = route
  const type = cells.some(cell => cell.ladder) ? 'Klettersteig' : cells.some(cell => cell.work === 'tunnel')
    ? 'Felstunnel' : alpine ? 'Bergpfad' : 'Naturpfad'
  for (let i = 0; i < Math.min(12, cells.length - 1); i++) {
    const at = cells[i].at, next = cells[i + 1].at
    if (Math.abs(next[0] - at[0]) + Math.abs(next[2] - at[2]) !== 1) continue
    const directions = [trailDirection(route.name, at, next, cells.length - i - 1, type)]
    if (!route.local) {
      const previous = i ? cells[i - 1].at : route.path[route.path.length - cells.length - 1]
      if (previous) directions.push(trailDirection('Bootssteg', at, previous, route.path.length - cells.length + i))
    }
    if (signs.mark(at, directions, ground, !alpine)) return
  }
}

function markTraverse(signs: TrailSigns, ground: TrailGround, path: readonly Vec3[], segment: readonly Vec3[],
  destination: string, local: string, footpath = false) {
  const junction = path.findIndex(at => sameCell(at, segment[0]))
  for (const [i, at] of segment.slice(0, Math.min(4, segment.length - 1)).entries()) {
    const hints = [trailDirection(destination, at, segment[i + 1], path.length - junction - i - 1, footpath ? 'Gratpfad' : undefined)]
    const back = i ? segment[i - 1] : path[junction - 1]
    if (back) hints.push(trailDirection(local, at, back, junction + i))
    if (signs.mark(at, hints, ground, footpath)) break
  }
}
