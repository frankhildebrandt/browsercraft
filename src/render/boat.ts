import {
  BoxGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, Vector3,
} from 'three'
import type { Pose } from '../game/player'
import type { BoatFrame } from '../game/voyage'
import { MOORED_BOAT } from '../world/dock'
import { oarStroke, rowPhase } from './oar-stroke'

type Piece = [x: number, y: number, z: number, width: number, height: number, depth: number]
const SEAT = .24

export class Boat {
  readonly object = new Group()
  mooring = MOORED_BOAT
  mooringHeading = 0
  private readonly boat = new Group()
  private readonly wake = new Group()
  readonly rowing = { phase: 0, grips: [new Vector3(), new Vector3()] as const }
  private readonly foam = new MeshBasicMaterial({ color: 0xcdfff1, transparent: true, opacity: 0, depthWrite: false })
  private readonly oars = [-1, 1].map(side => {
    const pivot = new Group()
    pivot.position.set(side * .88, .72, .43)
    const geometry = new BoxGeometry()
    const wood = new MeshLambertMaterial({ color: 0xa67247 })
    const paint = new MeshLambertMaterial({ color: 0xead8ac })
    const handle = new Mesh(geometry, wood)
    handle.scale.set(2.15, .08, .085)
    handle.position.x = side * .50
    const blade = new Mesh(geometry, paint)
    blade.scale.set(.58, .13, .3)
    blade.position.x = side * 1.58
    pivot.add(handle, blade)
    return pivot
  })

  constructor() {
    const hull: Piece[] = [], trim: Piece[] = [], benches: Piece[] = []
    const widths = [1.42, 1.78, 2, 2, 1.88, 1.44, .83, .38]
    widths.forEach((width, index) => {
      const z = -2.04 + index * .58
      hull.push([0, .07, z, width, .25, .58], [0, .24, z, width - .24, .16, .58])
      for (const side of [-1, 1]) {
        hull.push([side * (width - .17) / 2, .25, z, .17, .45, .58])
        trim.push([side * (width - .07) / 2, .47, z, .19, .105, .58])
      }
    })
    benches.push([0, .34, -1.06, 1.65, .12, .32], [0, .36, SEAT, 1.79, .12, .32], [0, .3, 1.52, .93, .1, .47])
    trim.push([0, .26, -2.32, 1.43, .47, .18], [0, .34, 2.28, .34, .52, .2])
    for (const side of [-1, 1]) trim.push([side * .88, .57, .43, .15, .31, .16])
    this.boat.add(this.parts(0x614332, hull), this.parts(0x328a81, trim), this.parts(0xcb9b67, benches),
      this.parts(0x896647, [[0, .94, -1.98, .075, 1.04, .075]]),
      this.parts(0xf0b566, [[.21, 1.38, -1.98, .42, .23, .04], [.47, 1.41, -1.98, .12, .17, .04]]),
      ...this.oars)

    const ripple = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
    for (let index = 0; index < 10; index++) {
      const streak = new Mesh(ripple, this.foam)
      const side = index % 2 ? 1 : -1
      const row = Math.floor(index / 2)
      streak.position.set(side * (.62 + row * .32), 0, -2.33 - row * .83)
      streak.scale.set(.16 + row * .04, 1, .95 + row * .15)
      streak.rotation.y = -.26 * side
      streak.renderOrder = 1
      this.wake.add(streak)
    }
    this.object.add(this.boat, this.wake)
  }

  update(frame: BoatFrame | undefined, time: number) {
    const [x, y, z] = frame?.position ?? this.mooring
    const strength = frame?.wake ?? 0
    const heading = frame?.heading ?? this.mooringHeading
    this.boat.position.set(x, y + Math.sin(time * 2.3) * .075, z)
    this.boat.rotation.set(Math.cos(time * 2.1) * .023, heading, Math.sin(time * 1.9) * .033, 'YXZ')
    this.rowing.phase = rowPhase(time)
    this.oars.forEach((oar, index) => {
      const side = index ? 1 : -1
      const { sweep, lift } = oarStroke(side, this.rowing.phase, strength)
      oar.rotation.set(0, sweep, lift)
      // A rower faces the stern, so their left hand follows the boat's right oar.
      oar.localToWorld(this.rowing.grips[1 - index].set(-side * .50, 0, 0))
    })
    this.wake.visible = strength > .01
    this.wake.position.set(x, y + .04, z)
    this.wake.rotation.y = heading
    this.wake.scale.set(1, 1, .8 + .26 * strength)
    this.foam.opacity = strength * (.38 + Math.sin(time * 7) * .07)
  }

  get riderPose(): Pose {
    const { x, y, z } = this.boat.position
    const yaw = this.boat.rotation.y
    return { position: [x + Math.sin(yaw) * SEAT, y, z + Math.cos(yaw) * SEAT], yaw, pitch: 0 }
  }

  private parts(color: number, pieces: Piece[]) {
    const mesh = new InstancedMesh(new BoxGeometry(), new MeshLambertMaterial({ color }), pieces.length)
    const matrix = new Matrix4()
    pieces.forEach(([x, y, z, width, height, depth], index) =>
      mesh.setMatrixAt(index, matrix.makeScale(width, height, depth).setPosition(x, y, z)))
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }
}
