import { BoxGeometry, CanvasTexture, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, TorusGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { CABLEWAY_ROPE_HEIGHT, cablePoint, spanPoint, type CablewayRoute } from '../world/cableway/route'
import { stationTop } from '../world/cableway/station-works'
import { towerHead } from '../world/cableway/tower-head'
import { cablewayFrame, cablewayYaw } from '../world/cableway/service'
import { cableRod, cablewayCabin } from './cableway-cabin'

const wire = new MeshStandardMaterial({ color: '#333a3c', metalness: .36, roughness: .55 })
const machinery = new MeshStandardMaterial({ color: '#364348', metalness: .36, roughness: .67 })
const ring = new TorusGeometry(.89, .14, 8, 24).rotateX(Math.PI / 2)
const hub = new CylinderGeometry(.19, .23, .42, 12)
const spoke = new BoxGeometry(.1, .10, 1.65)
const plate = new PlaneGeometry(4.0, 1.05)

function nameplate(route: CablewayRoute, mountain: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 168
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#21302e'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.strokeStyle = '#e9c581'
  ctx.lineWidth = 5
  ctx.strokeRect(4, 4, 632, 160)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#e9c581'
  ctx.font = 'bold 35px system-ui'
  ctx.fillText(mountain ? 'BERGSTATION' : 'TALSTATION', 320, 56)
  ctx.fillStyle = '#fff5db'
  ctx.font = 'bold 58px system-ui'
  ctx.fillText(route.name, 320, 132, 586)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  const sign = new Mesh(plate, new MeshBasicMaterial({ map, toneMapped: false }))
  return sign
}

function terminal(route: CablewayRoute, mountain: boolean) {
  const group = new Group(), sign = nameplate(route, mountain)
  const wheel = new Group()
  wheel.add(new Mesh(ring, machinery), new Mesh(hub, machinery))
  for (let i = 0; i < 3; i++) {
    const arm = new Mesh(spoke, machinery)
    arm.rotation.y = Math.PI / 3 * i
    wheel.add(arm)
  }
  const front = mountain ? -1 : 1
  wheel.position.set(.9, CABLEWAY_ROPE_HEIGHT, -2.72 * front)
  const tail = new Mesh(cableRod(new Vector3(0, CABLEWAY_ROPE_HEIGHT, 0), new Vector3(0, CABLEWAY_ROPE_HEIGHT, -2.72 * front), .067), wire)
  const mount = new Mesh(spoke, machinery)
  const roof = stationTop(route, mountain) - route[mountain ? 'mountain' : 'valley'][1] - 1
  const hubTop = CABLEWAY_ROPE_HEIGHT + .12
  mount.scale.set(3.2, (roof - hubTop) / .10, .22)
  mount.position.set(.9, (roof + hubTop) / 2, -2.72 * front)
  const fascia = sign.clone()
  fascia.position.set(0, roof + .16, front * 5.38)
  fascia.rotation.y = mountain ? Math.PI : 0
  const truss = []
  const a = (x: number, y: number) => new Vector3(x, y, front * 4.92)
  const bottom = roof - .95
  for (const height of [bottom - .52, bottom + .05]) truss.push(cableRod(a(-4.3, height), a(4.3, height), .091))
  for (let i = 0; i < 10; i++) {
    truss.push(cableRod(a(-4.3 + i * .86, bottom - (i % 2 ? .52 : 0)), a(-4.3 + (i + 1) * .86, bottom - (i % 2 ? 0 : .52)), .065))
  }
  for (const z of [-1.52, 1.52]) {
    const bracket = new Vector3(5.25, roof - .35, z)
    truss.push(cableRod(new Vector3(3.95, roof - .35, z), bracket, .07),
      cableRod(bracket, new Vector3(5.28, 3.87, z), .045))
  }
  const header = new Mesh(mergeGeometries(truss)!, machinery)
  truss.forEach(rod => rod.dispose())
  group.add(header, fascia)
  sign.position.set(5.34, 3.36, 0)
  sign.rotation.y = Math.PI / 2
  group.add(wheel, mount, tail, sign)
  group.position.set(...(mountain ? route.mountain : route.valley))
  group.rotation.y = cablewayYaw(route)
  return { group, wheel, sign, tail, header }
}

/** Draw each suspended span and drive the cabin from the same clock used for riding. */
export class CablewayRenderer {
  readonly object = new Group()
  private lines?: readonly CablewayRoute[]
  private readonly gondolas: ReturnType<typeof cablewayCabin>[] = []
  private release: (() => void)[] = []
  private readonly wheels: Group[][] = []

  setLines(lines?: readonly CablewayRoute[]) {
    if (this.lines === lines) return
    this.release.forEach(dispose => dispose())
    this.release = []
    this.gondolas.length = this.wheels.length = 0
    this.object.clear()
    this.lines = lines
    if (!lines?.length) return
    const livery = Math.floor(lines[0].mountain[0]) + Math.floor(lines[0].valley[2])
    for (const route of lines) {
      const pieces = []
      for (let n = 1; n < route.nodes.length; n++) {
        const a = route.nodes[n - 1], b = route.nodes[n]
        const count = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 6))
        let last = new Vector3(...a)
        for (let i = 1; i <= count; i++) {
          const next = new Vector3(...spanPoint(a, b, i / count))
          pieces.push(cableRod(last, next, .067))
          last = next
        }
      }
      for (let i = 1; i < route.nodes.length - 1; i++) {
        const [x, y, z] = route.nodes[i], yaw = cablewayYaw(route)
        const shoe = new Vector3(x, y + .17, z)
        const clamp = new Vector3(x - .32 * Math.cos(yaw), y + .22, z + .32 * Math.sin(yaw))
        pieces.push(cableRod(new Vector3(clamp.x, towerHead(route, i) + 1.15, clamp.z), clamp, .072),
          cableRod(clamp, shoe, .17, 10))
      }
      const geometry = mergeGeometries(pieces)!
      this.object.add(new Mesh(geometry, wire))
      pieces.forEach(piece => piece.dispose())
      this.release.push(() => geometry.dispose())
      const wheels: Group[] = []
      for (const upper of [false, true]) {
        const { group, wheel, sign, tail, header } = terminal(route, upper)
        this.object.add(group)
        wheels.push(wheel)
        this.release.push(() => { sign.material.map?.dispose(); sign.material.dispose(); tail.geometry.dispose(); header.geometry.dispose() })
      }
      this.wheels.push(wheels)
      const cabin = cablewayCabin((livery + route.id) % 2 !== 0)
      cabin.body.rotation.y = cablewayYaw(route)
      this.object.add(cabin.body)
      this.gondolas.push(cabin)
    }
  }

  update(time: number, visible: boolean) {
    this.object.visible = visible
    if (!visible || !this.lines) return
    for (const [i, line] of this.lines.entries()) {
      const frame = cablewayFrame(line, time), cabin = this.gondolas[i]
      cabin.body.position.set(...frame.position)
      const span = Math.hypot(line.valley[0] - line.mountain[0], line.valley[2] - line.mountain[2])
      const before = cablePoint(line, frame.progress - .5 / span), after = cablePoint(line, frame.progress + .5 / span)
      cabin.carriage.rotation.x = -Math.atan2(after[1] - before[1], Math.hypot(after[0] - before[0], after[2] - before[2]))
      cabin.doors.forEach((door, side) => { door.position.z = (side === 0 ? -1 : 1) * (frame.station ? .96 : .32) })
      const angle = frame.progress * span / .89
      this.wheels[i].forEach(w => { w.rotation.y = angle })
    }
  }
}
