import { BoxGeometry, CanvasTexture, Color, Group, Mesh, MeshStandardMaterial, SRGBColorSpace } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Vec3 } from '../world/grid'
import { WAGON_LENGTHS, metroWagons } from '../world/metro/network'
import { metroDoorSide } from '../game/metro-collisions'
import type { MetroNetwork, MetroRide } from '../world/metro/network'
import { metroSeat, metroTimetable } from '../world/metro/timetable'
import { MetroSigns } from './metro-signs'
import { MetroCurves } from './metro-curves'
import { MetroMonitor } from './metro-monitor'
import { sharedMetroDoor } from '../world/metro/shared-platform'
import { openAir } from '../world/metro/grades'

const paint = ['#b86d42', '#8a342f', '#376878', '#a0a371']
const stripe = ['#eac995', '#e7c788', '#b9e5d7', '#e0cda6']
const base = new MeshStandardMaterial({ color: '#363335', roughness: .85 })
const trim = new MeshStandardMaterial({ color: '#71665b', roughness: .65, metalness: .3 })
const lamps = new MeshStandardMaterial({ color: '#fff0bd', emissive: '#ffcf7e', emissiveIntensity: .7 })
const glazing = new MeshStandardMaterial({ color: '#9ebec4', roughness: .3, transparent: true, opacity: .28, depthWrite: false })
const seat = new MeshStandardMaterial({ color: '#684336', roughness: 1, emissive: '#603627', emissiveIntensity: .14 })
const ROOF = 3.15

interface Door { side: number; mesh: Mesh; closed: number; direction: -1 | 1 }
interface Wagon { group: Group; doors: Door[]; screens: Group }
type Model = { body: Group; panel: MeshStandardMaterial; door: BoxGeometry }

const models = new Map<number, Model>()

function enamel(style: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const context = canvas.getContext('2d')!
  context.fillStyle = paint[style]
  context.fillRect(0, 0, 64, 64)
  context.fillStyle = stripe[style]
  context.fillRect(0, 12, 64, 4)
  context.fillStyle = '#24190f30'
  context.fillRect(0, 51, 64, 13)
  for (let i = 4; i <= 60; i += 56) for (const y of [5, 57]) context.fillRect(i, y, 2, 2)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  return new MeshStandardMaterial({ map, roughness: style === 2 ? .38 : .65, metalness: .22,
    emissive: new Color(paint[style]), emissiveIntensity: .23 })
}

function model(style: number): Model {
  const known = models.get(style)
  if (known) return known
  const body = new Group(), panel = enamel(style), half = WAGON_LENGTHS[style]
  const pieces = new Map<MeshStandardMaterial, BoxGeometry[]>()
  const box = (material: MeshStandardMaterial, x: number, y: number, z: number,
    width: number, height: number, depth: number) => {
    let boxes = pieces.get(material)
    if (!boxes) pieces.set(material, boxes = [])
    boxes.push(new BoxGeometry(width, height, depth).translate(x, y, z))
  }
  box(base, 0, .88, 0, 2.48, .24, half * 2)
  box(trim, 0, ROOF, 0, 2.56, .18, half * 2 + .12)
  if (style !== 2) box(base, 0, ROOF + .16, 0, 1.9, .14, half * 1.9)
  box(lamps, 0, ROOF - .14, 0, .12, .08, half * 1.65)
  for (const sign of [-1, 1]) {
    box(base, 0, .44, sign * (half - .46), 1.68, .58, .69)
    box(trim, 0, .65, sign * (half + .1), .3, .16, .24)
    box(panel, 0, 1.51, sign * half, 2.48, 1.02, .16)
    box(panel, 0, 2.99, sign * half, 2.48, .24, .16)
    box(base, 0, 2.61, sign * (half - .26), 1.84, .94, .12)
    if (style !== 3) box(glazing, 0, 2.48, sign * half, 2.23, .94, .04)
    if (style === 1) box(trim, 0, 2.48, sign * half, .08, .97, .17)
    for (const x of [-1, 1]) {
      box(lamps, x * .83, 1.63, sign * (half + .1), .23, .23, .1)
      box(trim, x * 1.18, 2.49, sign * half, .13, .96, .17)
      box(panel, x * 1.18, 1.51, sign * (half + .8) / 2, .14, 1.02, half - .8)
      box(panel, x * 1.18, 2.99, sign * (half + .8) / 2, .14, .24, half - .8)
      box(trim, x * 1.18, 2.49, sign * .84, .14, .96, .12)
      if (style !== 3) box(glazing, x * 1.18, 2.48, sign * (half + .8) / 2, .04, .94, half - .83)
      if (style === 0 || style === 1) box(trim, x * 1.18, 2.49, sign * (half + .8) / 2, .14, .96, .09)
      box(seat, x * .99, 1.28, sign * 1.66, .41, .24, 1.02)
      box(seat, x * 1.10, 1.56, sign * 1.66, .12, .55, 1.02)
    }
  }
  for (const [material, boxes] of pieces) {
    const geometry = mergeGeometries(boxes)!
    body.add(new Mesh(geometry, material))
    boxes.forEach(piece => piece.dispose())
  }
  const result = { body, panel, door: new BoxGeometry(.13, 1.94, .77) }
  models.set(style, result)
  return result
}

function wagon(style: number, monitor: MetroMonitor): Wagon {
  const { body, panel, door } = model(style)
  const group = body.clone()
  const doors: Door[] = []
  for (const side of [-1, 1]) for (const direction of [-1, 1] as const) {
    const mesh = new Mesh(door, panel)
    const closed = direction * .39
    mesh.position.set(side * 1.25, 1.99, closed)
    group.add(mesh)
    doors.push({ side, mesh, closed, direction })
  }
  const screens = monitor.mount(WAGON_LENGTHS[style])
  group.add(screens)
  return { group, doors, screens }
}

/** Build visible cars on demand and share their static geometry within each livery. */
export class MetroTrains {
  readonly object = new Group()
  private network?: MetroNetwork
  private readonly wagons = new Map<string, Wagon>()
  private readonly monitors = new Map<string, MetroMonitor>()
  private readonly signs = new MetroSigns()
  private readonly curves = new MetroCurves()

  setNetwork(network?: MetroNetwork) {
    this.network = network
    this.object.clear()
    this.wagons.clear()
    for (const monitor of this.monitors.values()) monitor.dispose()
    this.monitors.clear()
    this.signs.setNetwork(network)
    this.curves.setNetwork(network)
    if (network) this.object.add(this.signs.object, this.curves.object)
  }

  passengerPosition(time: number) {
    return (ride: MetroRide) => {
      const line = this.network?.lines[ride.line]
      if (line) return metroSeat(metroTimetable(line).frame(ride.car, time, ride.wagon), ride)
    }
  }

  update(time: number, [x, y, z]: Vec3, visible: boolean) {
    this.object.visible = visible
    if (!this.network || !visible) return
    this.signs.update([x, y, z])
    this.curves.update([x, y, z])
    for (const line of this.network.lines) {
      const timetable = metroTimetable(line)
      const updated = new Set<number>()
      for (let car = 0; car < timetable.cars; car++) for (const wagonIndex of metroWagons(line)) {
        const trainId = `${line.id}:${car}`
        const id = `${trainId}:${wagonIndex}`
        let train = this.wagons.get(id)
        const frame = timetable.frame(car, time, wagonIndex)
        const distance = (x - frame.position[0]) ** 2 + (z - frame.position[2]) ** 2
        const dy = frame.position[1] - y
        if (distance + dy ** 2 >= 110 ** 2 ||
          Math.abs(dy) > 12 && !openAir(line, frame.position[0] - .5, frame.position[2] - .5)) {
          if (train) train.group.visible = false
          continue
        }
        let monitor = this.monitors.get(trainId)
        if (!monitor) this.monitors.set(trainId, monitor = new MetroMonitor(line.id))
        if (!train) {
          this.wagons.set(id, train = wagon(line.style, monitor))
          this.object.add(train.group)
        }
        train.screens.visible = distance < 24 ** 2
        if (train.screens.visible && !updated.has(car)) {
          monitor.update(timetable.journey(car, time, 4), this.network.stops)
          updated.add(car)
        }
        train.group.visible = true
        train.group.position.set(...frame.position)
        train.group.rotation.set(frame.pitch ?? 0, frame.yaw, 0, 'YXZ')
        const stop = frame.stop === undefined ? undefined : this.network.stops[frame.stop]
        const open = stop ? metroDoorSide(stop, frame) : 0
        const both = stop && sharedMetroDoor(stop, frame.returning)
        for (const { side, mesh, closed, direction } of train.doors) {
          mesh.position.z = closed + (both || side === open ? direction * .72 : 0)
        }
      }
    }
  }
}
