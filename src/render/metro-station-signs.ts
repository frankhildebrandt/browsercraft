import { metroDeparture, metroTransferLines } from '../ui/metro-wayfinding'
import type { Vec3 } from '../world/grid'
import { surfaceStationCell, WIDE_METRO_TRACKS, type MetroNetwork, type MetroPassageTurn, type MetroStop } from '../world/metro/network'
import { sharedMetroDoor, sharedPlatformAccess } from '../world/metro/shared-platform'
import { metroStairs, metroTransferLevel, stairCell } from '../world/metro/stairs'
import { platformStair } from '../world/metro/platform-stair'

export interface MetroSignSpec {
  position: Vec3
  line: number
  title: string
  subtitle: string
  yaw: number
  ceiling?: number
  transfers?: number[]
  direct?: boolean
  arrow?: string
  branches?: { line: number; arrow: string }[]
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
    const { direction, next } = metroDeparture(stop, network, track === 1)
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

/** Mark the stair entrance on both tracks and guide approaching passengers around the corners. */
function stairSigns(stop: MetroStop, partner: MetroStop, network: MetroNetwork): MetroSignSpec[] {
  const down = stop.platform[1] > partner.platform[1]
  const { cell, sign, gap } = down ? platformStair(stop, partner) : platformStair(partner, stop)
  const y = stop.platform[1]
  const label = { line: partner.line, title: 'Umstieg' }
  const line = network.lines[partner.line].name
  const position = (u: number, v: number): Vec3 => {
    const [x, , z] = cell(u, y, v)
    return [x + .5, y + 2.65, z + .5]
  }
  if (down) return [-1, 1].map(side => ({
    ...label, arrow: '↓', subtitle: line, position: position(4, -2), yaw: wallYaw(partner.axis, sign * side),
    ceiling: y + (gap > 4 ? 4 : stop.style === 3 ? 7 : 5),
  }))
  const signs: MetroSignSpec[] = []
  for (const side of [-1, 1]) {
    const landing = position(side > 0 ? 4 : -5, side * 2)
    const facing = wallYaw(stop.axis, sign * side)
    signs.push({ ...label, arrow: '↑', subtitle: line, position: landing, yaw: facing, ceiling: y + 4 })
    const returning = sign * side === stop.side
    const { next } = metroDeparture(stop, network, returning)
    signs.push({ line: stop.line, title: `Gleis ${returning ? 2 : 1}`, arrow: '↑', subtitle: next?.name ?? stop.name,
      position: landing, yaw: facing + Math.PI })
    const yaw = wallYaw(partner.axis, side)
    const arrow = sign * (partner.axis === 0 ? Math.cos(yaw) : -Math.sin(yaw)) > 0 ? '→' : '←'
    signs.push({ ...label, arrow, subtitle: 'Zur Treppe', yaw, position: position(0, 4.52 * side) })
  }
  return signs
}

function onwardSign(network: MetroNetwork, exits: MetroPassageTurn['exits']) {
  const leftToRight = [...exits].sort((a, b) => a.turn - b.turn)
  const choices = leftToRight.map(({ line, turn }) => ({ line, arrow: turn < 0 ? '←' : turn > 0 ? '→' : '↑' }))
  const { line, arrow } = choices[0]
  return { line, title: 'Umstieg', subtitle: network.lines[line].name, arrow,
    branches: choices.length > 1 ? choices : undefined }
}

function passageSigns(network: MetroNetwork): MetroSignSpec[] {
  return (network.passageTurns ?? []).map(({ at: [x, level, z], facing: [dx, dz], exits }) => {
    const sign = onwardSign(network, exits)
    return { ...sign, yaw: Math.atan2(dx, dz), ceiling: level + 3,
      position: [x + .5 + 2.25 * dx, level + 2.45, z + .5 + 2.25 * dz] }
  })
}

export function stationSigns(network: MetroNetwork): MetroSignSpec[] {
  const stations = network.stops.flatMap(stop => {
    const { line, name: title, axis, oppositeRail } = stop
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
    if (stop.platformStair !== undefined) signs.push(...stairSigns(stop, network.stops[stop.platformStair], network))
    if (stop.enclosedStairs && (stop.platformStair === undefined || stop.sharedEntrance === undefined)) {
      const [bx, by, bz] = metroStairs(stop).bottom
      const [sx, , sz] = stop.shaft
      const dir = (axis === 0 ? bx < sx : bz < sz) ? -1 : 1
      const [x, y, z] = stairCell(stop, stop.straightStairs ? 5 : 6 * dir, by + 2.65, 0)
      const owner = typeof stop.sharedEntrance === 'number' ? network.stops[stop.sharedEntrance] : stop
      const underground = owner.sharedEntrance === 'underground'
      const subtitle = underground ? '↑ Zum Verbindungsgang' : stop.sharedEntrance === undefined ? '↑ Zur Treppe' : '↑ Über den Verbindungsgang'
      signs.push({ line, title: underground ? 'Umstieg' : stop.hub ? 'Ausgang Bootssteg' : 'Ausgang', subtitle,
        transfers: stop.platformStair === undefined ? transfers : undefined,
        position: [x + .5, y, z + .5], yaw: wallYaw(axis === 0 ? 1 : 0, stop.straightStairs ? -1 : dir),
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
    const transfer = stop.transfer && stop.platformStair === undefined && metroStairs(stop).port
    if (transfer && transfers.length) {
      const [sx, , sz] = stop.shaft
      const along = axis === 0 ? transfer[0] - Math.floor(sx) : transfer[1] - Math.floor(sz)
      const dir = Math.sign(along)
      const [px, , pz] = stairCell(stop, along - dir * 3, 0, stop.straightStairs ? 0 : 2)
      const level = metroTransferLevel(stop)
      const position: Vec3 = [px + .5, level + 2.45, pz + .5]
      const yaw = wallYaw(axis === 0 ? 1 : 0, dir)
      signs.push({ line, title: 'Gleise 1 und 2', arrow: '↓', subtitle: network.lines[line].name, yaw, position, ceiling: level + 3 })
      const onward = onwardSign(network, stop.passageExits ?? transfers.map(line => ({ line, turn: 0 })))
      signs.push({ ...onward, yaw: yaw + Math.PI, position })
    }
    return signs
  })
  return stations.concat(passageSigns(network))
}
