import { Group, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { cablePoint, cablewayOffset, cablewayYaw, spanPoint, type CablewayRoute } from '../world/cableway/route'
import { CABLEWAY_STRANDS, CABLEWAY_TERMINAL_LENGTH, CABLEWAY_TURN_RADIUS } from '../world/cableway/rope-loop'
import { CABLEWAY_CARS, cablewayFrame, cablewayTimetable, type CablewayFrame } from '../world/cableway/service'
import { towerHead } from '../world/cableway/tower-head'
import { cableRod, cablewayCabin } from './cableway-cabin'
import { cablewayTerminal } from './cableway-terminal'

const wire = new MeshStandardMaterial({ color: '#333a3c', metalness: .36, roughness: .55 })

/** Join the two suspended strands to matching sheaves on each tower. */
function suspendedRopes(route: CablewayRoute) {
  const yaw = cablewayYaw(route), pieces = []
  for (const across of CABLEWAY_STRANDS) {
    for (let n = 1; n < route.nodes.length; n++) {
      const a = cablewayOffset(route.nodes[n - 1], yaw, across), b = cablewayOffset(route.nodes[n], yaw, across)
      const count = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 6))
      let last = new Vector3(...a)
      for (let i = 1; i <= count; i++) {
        const next = new Vector3(...spanPoint(a, b, i / count))
        pieces.push(cableRod(last, next, .067))
        last = next
      }
    }
    for (let i = 1; i < route.nodes.length - 1; i++) {
      const [x, y, z] = route.nodes[i], shoe = new Vector3(...cablewayOffset([x, y + .17, z], yaw, across))
      const clamp = new Vector3(...cablewayOffset([x, y + .22, z], yaw, across - .32))
      pieces.push(cableRod(new Vector3(clamp.x, towerHead(route, i) + 1.15, clamp.z), clamp, .072),
        cableRod(clamp, shoe, .17, 10))
    }
  }
  const geometry = mergeGeometries(pieces)!
  pieces.forEach(piece => piece.dispose())
  return new Mesh(geometry, wire)
}

function carriagePitch(route: CablewayRoute, span: number, { progress, station, descending }: CablewayFrame) {
  if (progress === undefined || station) return 0
  const before = cablePoint(route, progress - .5 / span), after = cablePoint(route, progress + .5 / span)
  return Math.atan2(after[1] - before[1], Math.hypot(after[0] - before[0], after[2] - before[2])) * (descending ? 1 : -1)
}

interface Line { route: CablewayRoute; cabins: ReturnType<typeof cablewayCabin>[]; wheels: Group[] }

/** Draw both strands and drive each cabin from the same clock used for riding. */
export class CablewayRenderer {
  readonly object = new Group()
  private lines?: readonly CablewayRoute[]
  private readonly models: Line[] = []
  private release: (() => void)[] = []

  setLines(lines?: readonly CablewayRoute[]) {
    if (this.lines === lines) return
    this.release.forEach(dispose => dispose())
    this.release = []
    this.models.length = 0
    this.object.clear()
    this.lines = lines
    if (!lines?.length) return
    const livery = Math.floor(lines[0].mountain[0]) + Math.floor(lines[0].valley[2])
    for (const route of lines) {
      const ropes = suspendedRopes(route)
      this.object.add(ropes)
      this.release.push(() => ropes.geometry.dispose())
      const wheels = [false, true].map(mountain => {
        const { group, wheel, dispose } = cablewayTerminal(route, mountain, wire)
        this.object.add(group)
        this.release.push(dispose)
        return wheel
      })
      const cabins = CABLEWAY_CARS.map(() => cablewayCabin((livery + route.id) % 2 !== 0))
      this.object.add(...cabins.map(cabin => cabin.body))
      this.models.push({ route, cabins, wheels })
    }
  }

  update(time: number, visible: boolean) {
    this.object.visible = visible
    if (!visible) return
    for (const { route, cabins, wheels } of this.models) {
      const { span, period } = cablewayTimetable(route)
      for (const car of CABLEWAY_CARS) {
        const frame = cablewayFrame(route, time, car), cabin = cabins[car]
        cabin.body.position.set(...frame.position)
        cabin.body.rotation.y = frame.yaw
        cabin.carriage.rotation.x = carriagePitch(route, span, frame)
        cabin.doors.forEach((door, side) => { door.position.z = (side === 0 ? -1 : 1) * (frame.station ? .96 : .32) })
      }
      const angle = -2 * time * (span + CABLEWAY_TERMINAL_LENGTH) / (period * CABLEWAY_TURN_RADIUS)
      wheels.forEach(wheel => { wheel.rotation.y = angle })
    }
  }
}
