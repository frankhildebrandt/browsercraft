import { metroTransferLines } from '../ui/metro-wayfinding'
import type { Vec3 } from '../world/grid'
import { surfaceStationCell, WIDE_METRO_TRACKS, type MetroNetwork, type MetroStop } from '../world/metro/network'
import { sharedMetroDoor, sharedPlatformAccess } from '../world/metro/shared-platform'
import { metroStairs, metroTransferLevel, stairCell } from '../world/metro/stairs'

export interface MetroSignSpec {
  position: Vec3
  line: number
  title: string
  subtitle: string
  yaw: number
  ceiling?: number
  transfers?: number[]
  direct?: boolean
}

function wallYaw(axis: 0 | 1, normal: number) {
  return axis === 0 ? (normal > 0 ? 0 : Math.PI) : (normal > 0 ? Math.PI / 2 : -Math.PI / 2)
}

function platformSigns(stop: MetroStop, network: MetroNetwork, transfers: number[]): MetroSignSpec[] {
  const { axis, side, line, name: title, oppositeRail } = stop
  const route = network.lines[line]
  const signs: MetroSignSpec[] = []
  const forward = route.stops.filter(visit => !visit.returning)
  const terminals = [forward.at(-1)!.id, forward[0].id]
  for (const [track, rail] of [stop.rail, oppositeRail].entries()) {
    if (!rail) continue
    const [rx, ry, rz] = rail
    const normal = track === 0 ? side : -side
    const shared = sharedMetroDoor(stop, track === 1)
    const across = -(shared ? 3.2 : oppositeRail ? 4.49 : 9.49) * normal
    const yaw = wallYaw(axis, shared || stop.surface ? -normal : normal)
    const circuit = track && route.reverse ? route.reverse : route
    const visits = circuit.stops.filter(visit => !!visit.returning === !!track)
    const index = visits.findIndex(visit => visit.id === stop.id)
    const visit = visits[index]
    const next = visits[(index + 1) % visits.length]
    const here = visit?.point === undefined ? undefined : circuit.track[visit.point]
    const out = visit?.point === undefined ? undefined : circuit.track[visit.point + 1]
    const direction = here && out ? Math.sign(out[axis] - here[axis]) : 1
    const endpoint = route.kind === 'ring' || stop.id === terminals[track] ? next?.id ?? terminals[track] : terminals[track]
    const name = network.stops[endpoint].name
    const destination = (facing: number) => {
      const arrow = direction * (axis === 0 ? Math.cos(facing) : -Math.sin(facing)) >= 0 ? '→' : '←'
      return oppositeRail ? `Gleis ${track + 1} · ${arrow} ${name}` : `${arrow} ${route.name}`
    }
    if (stop.surface) {
      const [sx, sy, sz] = surfaceStationCell(stop, -8, ry + 4.4, WIDE_METRO_TRACKS / 2 + (track === 0 ? -3 : 3))
      signs.push({ line, title, subtitle: destination(yaw), transfers, yaw, position: [sx + .5, sy, sz + .5], ceiling: ry + 5 })
      continue
    }
    const position: Vec3 = [rx + (axis === 1 ? across : 5 * direction), ry + (shared ? 4.4 : 4),
      rz + (axis === 0 ? across : 5 * direction)]
    signs.push({ line, title, subtitle: destination(yaw), transfers, direct: shared && transfers.length === 1, yaw,
      position, ceiling: shared ? ry + 6 : undefined })
    if (shared) signs.push({ line, title, subtitle: destination(yaw + Math.PI), transfers, yaw: yaw + Math.PI, position })
  }
  return signs
}

export function stationSigns(network: MetroNetwork): MetroSignSpec[] {
  return network.stops.flatMap(stop => {
    const { line, name: title, axis, side, oppositeRail } = stop
    const [x, y, z] = stop.entrance
    const direction = stop.surface ? Math.sign(stop.entrance[axis * 2] - stop.platform[axis * 2]) : 1
    const transfers = metroTransferLines(stop, network.stops)
    const signs: MetroSignSpec[] = []
    if (stop.sharedEntrance === undefined) signs.push({
      line, title, subtitle: stop.viaduct ? 'U-BAHN · HOCHBAHNSTEIG' : stop.surface ? 'U-BAHN · BAHNSTEIG' : oppositeRail ? 'U-BAHN · TREPPE' : 'U-BAHN · AUFZUG',
      position: [x + (axis === 0 ? .509 * direction : 0), y + (stop.viaduct ? 3.5 : stop.surface ? 2.5 : 3.48), z + (axis === 1 ? .509 * direction : 0)],
      yaw: wallYaw(axis === 0 ? 1 : 0, direction), transfers,
    })
    if (stop.dockAccess && stop.dockPosts?.length) {
      const [dx, dy, dz] = stop.dockAccess
      const toward = (network.dockPath?.[1]?.at[0] ?? dx) - dx
      const arrow = toward === 0 ? '↑' : toward > 0 ? '→' : '←'
      signs.push({ line, title: 'U-Bahn Bootssteg', subtitle: `${arrow} Zum Bahnhof`, transfers,
        position: [dx + .5, dy + 4.5, dz + 1.009], yaw: 0 })
    }
    if (stop.enclosedStairs) {
      const [bx, by, bz] = metroStairs(stop).bottom
      const [sx, , sz] = stop.shaft
      const dir = (axis === 0 ? bx < sx : bz < sz) ? -1 : 1
      const [x, y, z] = stairCell(stop, 6 * dir, by + 2.65, 0)
      const subtitle = stop.sharedEntrance === undefined ? '↑ Zur Treppe' : '↑ Über den Verbindungsgang'
      signs.push({ line, title: stop.hub ? 'Ausgang Bootssteg' : 'Ausgang', subtitle, transfers,
        position: [x + .5, y, z + .5], yaw: wallYaw(axis === 0 ? 1 : 0, dir),
        ceiling: by + (stop.style === 3 ? 7 : 5) })
    }
    signs.push(...platformSigns(stop, network, transfers))
    if (stop.sharedPlatform) {
      const peer = network.stops.find(other => other.id < stop.id && other.interchange === stop.interchange && other.sharedPlatform)
      if (peer && (peer.sharedEntrance !== undefined || stop.sharedEntrance !== undefined)) {
        const [px, py, pz] = sharedPlatformAccess(peer, stop).bottom
        signs.push({ line, title: 'Ausgang', subtitle: '↑ Zum Verbindungsgang', yaw: wallYaw(axis === 0 ? 1 : 0, 1),
          position: [px + (axis === 0 ? 2.5 : .5), py + 3, pz + (axis === 1 ? 2.5 : .5)], ceiling: py + 5 })
      }
    }
    const transfer = stop.transfer && metroStairs(stop).port
    if (transfer && transfers.length) {
      const others = transfers.map(line => `U${line + 1}`).join(' · ')
      const [sx, , sz] = stop.shaft
      const along = axis === 0 ? transfer[0] - Math.floor(sx) : transfer[1] - Math.floor(sz)
      const dir = Math.sign(along)
      const [px, , pz] = stairCell(stop, along - dir * 3, 0, 0)
      const yaw = wallYaw(axis, side)
      const arrow = dir * (axis === 0 ? Math.cos(yaw) : -Math.sin(yaw)) >= 0 ? '→' : '←'
      signs.push({ line, title: 'Umstieg', subtitle: `${arrow} ${others}`, yaw,
        position: [px + .5 + (axis === 1 ? side * .51 : 0), metroTransferLevel(stop) + 1.9,
          pz + .5 + (axis === 0 ? side * .51 : 0)] })
    }
    return signs
  })
}
