import { BoxGeometry, CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import type { Vec3 } from '../world/grid'
import { surfaceStationCell, WIDE_METRO_TRACKS, type MetroNetwork } from '../world/metro/network'
import { metroStairs, metroTransferLevel, stairCell } from '../world/metro/stairs'
import { sharedMetroDoor } from '../world/metro/shared-platform'
import { tunnelSigns, type MetroSignSpec } from './metro-tunnel-signs'

type Placard = Mesh<PlaneGeometry, MeshBasicMaterial>
type Sign = MetroSignSpec
const facade = new PlaneGeometry(2.92, 2.92 * 144 / 512)
const hanger = new BoxGeometry(.075, 1, .075)
const iron = new MeshBasicMaterial({ color: '#344247' })
const colors = ['#77e5ff', '#ffa4ce', '#c0b1ff']

function placard({ position, line, title, subtitle, yaw }: Sign): Placard {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 144
  const ctx = canvas.getContext('2d')!
  const accent = colors[line]
  ctx.fillStyle = '#172c28'
  ctx.fillRect(0, 0, 512, 144)
  ctx.strokeStyle = accent
  ctx.lineWidth = 6
  ctx.strokeRect(3, 3, 506, 138)
  ctx.fillStyle = accent
  ctx.fillRect(18, 24, 82, 96)
  ctx.font = 'bold 48px system-ui'
  ctx.fillStyle = '#172c28'
  ctx.textAlign = 'center'
  ctx.fillText(`U${line + 1}`, 59, 90)
  ctx.fillStyle = '#f9efce'
  ctx.textAlign = 'left'
  ctx.font = 'bold 40px system-ui'
  ctx.fillText(title, 116, 72, 378)
  ctx.fillStyle = accent
  ctx.font = '600 23px system-ui'
  ctx.fillText(subtitle, 116, 108, 378)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  const sign = new Mesh(facade, new MeshBasicMaterial({ map, toneMapped: false }))
  sign.position.set(...position)
  sign.rotation.y = yaw
  return sign
}

function wallYaw(axis: 0 | 1, normal: number) {
  return axis === 0 ? (normal > 0 ? 0 : Math.PI) : (normal > 0 ? Math.PI / 2 : -Math.PI / 2)
}

function hang(sign: Placard, ceiling: number) {
  const height = ceiling - sign.position.y - .35
  for (const side of [-1, 1]) {
    const rod = new Mesh(hanger, iron)
    rod.scale.y = height
    rod.position.set(side * 1.14, .35 + height / 2, -.035)
    sign.add(rod)
  }
}

function signsFor(network: MetroNetwork): Sign[] {
  return network.stops.flatMap(stop => {
    const { line, name: title, axis, side, oppositeRail } = stop
    const [x, y, z] = stop.entrance
    const direction = stop.surface ? Math.sign(stop.entrance[axis * 2] - stop.platform[axis * 2]) : 1
    const signs: Sign[] = [{
      line, title, subtitle: stop.surface ? 'U-BAHN · BAHNSTEIG' : oppositeRail ? 'U-BAHN · TREPPE' : 'U-BAHN · AUFZUG',
      position: [x + (axis === 0 ? .509 * direction : 0), y + (stop.surface ? 2.5 : 3.48), z + (axis === 1 ? .509 * direction : 0)],
      yaw: wallYaw(axis === 0 ? 1 : 0, direction),
    }]
    const route = network.lines[line]
    if (stop.dockAccess && stop.dockPosts?.length) {
      const [dx, dy, dz] = stop.dockAccess
      const toward = (network.dockPath?.[1]?.at[0] ?? dx) - dx
      const arrow = toward === 0 ? '↑' : toward > 0 ? '→' : '←'
      signs.push({ line, title: 'U-Bahn Bootssteg', subtitle: `${arrow} Zum Bahnhof`,
        position: [dx + .5, dy + 4.5, dz + 1.009], yaw: 0 })
    }
    if (stop.enclosedStairs) {
      const [bx, by, bz] = metroStairs(stop).bottom
      const [sx, , sz] = stop.shaft
      const dir = (axis === 0 ? bx < sx : bz < sz) ? -1 : 1
      const [x, y, z] = stairCell(stop, 6 * dir, by + 2.65, 0)
      signs.push({ line, title: stop.hub ? 'Ausgang Bootssteg' : 'Ausgang', subtitle: '↑ Zur Treppe',
        position: [x + .5, y, z + .5], yaw: wallYaw(axis === 0 ? 1 : 0, dir),
        ceiling: by + (stop.style === 3 ? 7 : 5) })
    }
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
      const arrow = direction * (axis === 0 ? Math.cos(yaw) : -Math.sin(yaw)) >= 0 ? '→' : '←'
      const endpoint = route.kind === 'ring' || stop.id === terminals[track] ? next?.id ?? terminals[track] : terminals[track]
      const name = network.stops[endpoint].name
      const subtitle = oppositeRail ? `Gleis ${track + 1} · ${arrow} ${name}` : `${arrow} ${route.name}`
      if (stop.surface) {
        const [sx, sy, sz] = surfaceStationCell(stop, -8, ry + 4.4, WIDE_METRO_TRACKS / 2 + (track === 0 ? -3 : 3))
        signs.push({ line, title, subtitle, yaw, position: [sx + .5, sy, sz + .5], ceiling: ry + 5 })
        continue
      }
      signs.push({ line, title, subtitle, yaw,
        position: [rx + (axis === 1 ? across : 5 * direction), ry + (shared ? 4.4 : 4),
          rz + (axis === 0 ? across : 5 * direction)], ceiling: shared ? ry + 6 : undefined })
    }
    const transfer = stop.transfer && metroStairs(stop).port
    if (transfer) {
      const others = network.stops.filter(other => other.transfer && other.interchange === stop.interchange && other.line !== line)
        .map(other => `U${other.line + 1}`).join(' · ')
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

export class MetroSigns {
  readonly object = new Group()
  private specs: Sign[] = []
  private readonly signs = new Map<number, Placard>()

  setNetwork(network?: MetroNetwork) {
    for (const { material } of this.signs.values()) {
      material.map?.dispose()
      material.dispose()
    }
    this.signs.clear()
    this.object.clear()
    this.specs = network ? [...signsFor(network), ...tunnelSigns(network)] : []
  }

  update([x, y, z]: Vec3) {
    for (const [id, spec] of this.specs.entries()) {
      const [sx, sy, sz] = spec.position
      const near = (x - sx) ** 2 + (z - sz) ** 2 < 45 ** 2 && Math.abs(y - sy) < 9
      let sign = this.signs.get(id)
      if (!sign && near) {
        sign = placard(spec)
        if (spec.ceiling !== undefined) hang(sign, spec.ceiling)
        this.signs.set(id, sign)
        this.object.add(sign)
      }
      if (sign) sign.visible = near
    }
  }
}
