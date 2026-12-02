import { BoxGeometry, CanvasTexture, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, TorusGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { CABLEWAY_ROPE_HEIGHT, cablewayYaw, type CablewayRoute } from '../world/cableway/route'
import { CABLEWAY_TERMINAL_LENGTH, CABLEWAY_TURN_LEAD, CABLEWAY_TURN_RADIUS, terminalRopePoint } from '../world/cableway/rope-loop'
import { STATION_LEFT, stationTop } from '../world/cableway/station-works'
import { cableRod } from './cableway-cabin'

const radius = CABLEWAY_TURN_RADIUS
const machinery = new MeshStandardMaterial({ color: '#364348', metalness: .36, roughness: .67 })
const ring = new TorusGeometry(radius - .12, .14, 8, 36).rotateX(Math.PI / 2)
const hub = new CylinderGeometry(.25, .31, .48, 12)
const spoke = new BoxGeometry(.1, .10, 2 * radius - .3)
const mountBox = new BoxGeometry(.32, 1, .38)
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
  return new Mesh(plate, new MeshBasicMaterial({ map, toneMapped: false }))
}

function terminalRope(back: number) {
  const turns = Array.from({ length: 25 }, (_, i) => CABLEWAY_TURN_LEAD + Math.PI * radius * i / 24)
  const points = [0, ...turns, CABLEWAY_TERMINAL_LENGTH].map(distance => {
    const { across, along } = terminalRopePoint(distance)
    return new Vector3(across, CABLEWAY_ROPE_HEIGHT, back * along)
  })
  const pieces = points.slice(1).map((next, i) => cableRod(points[i], next, .067))
  const geometry = mergeGeometries(pieces)!
  pieces.forEach(piece => piece.dispose())
  return geometry
}

function terminalHeader(front: number, roof: number) {
  const left = STATION_LEFT + .35, right = 4.3, segments = 14
  const pieces = [], bottom = roof - .95
  const a = (x: number, y: number) => new Vector3(x, y, front * 4.92)
  for (const height of [bottom - .52, bottom + .05]) pieces.push(cableRod(a(left, height), a(right, height), .091))
  for (let i = 0; i < segments; i++) {
    const x = left + (right - left) * i / segments, next = left + (right - left) * (i + 1) / segments
    const step = i % 2 ? .52 : 0
    pieces.push(cableRod(a(x, bottom - step), a(next, bottom - (.52 - step)), .065))
  }
  for (const z of [-1.52, 1.52]) {
    const bracket = new Vector3(5.25, roof - .35, z)
    pieces.push(cableRod(new Vector3(3.95, roof - .35, z), bracket, .07),
      cableRod(bracket, new Vector3(5.28, 3.87, z), .045))
  }
  const geometry = mergeGeometries(pieces)!
  pieces.forEach(piece => piece.dispose())
  return geometry
}

export function cablewayTerminal(route: CablewayRoute, mountain: boolean, wire: MeshStandardMaterial) {
  const group = new Group(), sign = nameplate(route, mountain)
  const wheel = new Group()
  wheel.add(new Mesh(ring, machinery), new Mesh(hub, machinery))
  for (let i = 0; i < 4; i++) {
    const arm = new Mesh(spoke, machinery)
    arm.rotation.y = Math.PI / 4 * i
    wheel.add(arm)
  }
  const front = mountain ? -1 : 1, site = mountain ? route.mountain : route.valley
  const back = -front, rope = terminalRope(back)
  wheel.position.set(-radius, CABLEWAY_ROPE_HEIGHT, back * CABLEWAY_TURN_LEAD)
  const roof = stationTop(route, mountain) - site[1] - 1
  const mount = new Mesh(mountBox, machinery), hubTop = CABLEWAY_ROPE_HEIGHT + .18
  mount.scale.y = roof - hubTop
  mount.position.set(wheel.position.x, (roof + hubTop) / 2, wheel.position.z)
  const fascia = sign.clone()
  fascia.position.set(-radius, roof + .16, front * 5.38)
  fascia.rotation.y = mountain ? Math.PI : 0
  sign.position.set(5.34, 3.36, 0)
  sign.rotation.y = Math.PI / 2
  const header = terminalHeader(front, roof)
  group.add(wheel, mount, new Mesh(rope, wire), new Mesh(header, machinery), fascia, sign)
  group.position.set(...site)
  group.rotation.y = cablewayYaw(route)
  return {
    group, wheel,
    dispose() {
      sign.material.map?.dispose()
      sign.material.dispose()
      rope.dispose()
      header.dispose()
    },
  }
}
