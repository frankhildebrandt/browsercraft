import { BoxGeometry, BufferGeometry, Color, Float32BufferAttribute, Group, InstancedMesh, LineBasicMaterial, LineSegments,
  MeshLambertMaterial, Object3D } from 'three'
import type { GliderPose } from '../game/glider'

const fabric = new MeshLambertMaterial({ color: 0xffffff })
const square = new BoxGeometry(1, 1, 1)
const cords = new LineBasicMaterial({ color: 0x403c39 })
const palette = [0x386e72, 0x458a8a, 0xf5cb83, 0xf2e3bc].map(color => new Color(color))
const ribs = 11
const ribWidth = .414
const halfSpan = (ribs - 1) / 2
const arch = (span: number) => .46 - (Math.abs(span) / halfSpan) ** 1.6 * .55

function canopy() {
  const wing = new InstancedMesh(square, fabric, ribs * 3)
  const part = new Object3D()
  const rig: number[] = []
  const panel = (index: number, x: number, y: number, z: number, depth: number, color: Color) => {
    part.position.set(x, y, z)
    part.scale.set((ribWidth + .014) / Math.cos(part.rotation.z), .105, depth)
    part.updateMatrix()
    wing.setMatrixAt(index, part.matrix)
    wing.setColorAt(index, color)
  }
  for (let i = 0; i < ribs; i++) {
    const span = i - halfSpan
    const tip = Math.abs(span) / halfSpan
    const x = span * ribWidth
    const left = arch(span - .5), right = arch(span + .5)
    const y = (left + right) * .5
    part.rotation.z = Math.atan2(right - left, ribWidth)
    const front = 1.13 - tip ** 2 * .64
    const chord = 1.22 - tip * .41
    panel(i * 3, x, y, front - .07, .14, palette[tip > .7 ? 2 : 3])
    panel(i * 3 + 1, x, y - .017, front - .14 - chord * .5, chord, palette[i % 2])
    panel(i * 3 + 2, x, y - .042, front - .20 - chord, .12, palette[2])
    if (span && i % 2 === 0) {
      const grip = Math.sign(span) * .38
      rig.push(grip, -1.09, .46, x, y - .055, front - .21,
        grip, -1.09, .46, x, y - .067, front - chord)
    }
  }
  const wires = new BufferGeometry()
  wires.setAttribute('position', new Float32BufferAttribute(rig, 3))
  return { wing, wires }
}

let models: ReturnType<typeof canopy> | undefined

/** Animate the same voxel canopy for the cockpit, the local model and remote pilots. */
export class GliderView {
  readonly object = new Group()
  private readonly tilt = new Group()
  private readonly wing: InstancedMesh
  private target?: GliderPose

  constructor() {
    const { wing, wires } = models ??= canopy()
    this.wing = wing.clone()
    this.tilt.position.y = 2.65
    this.tilt.add(this.wing, new LineSegments(wires, cords))
    this.object.add(this.tilt)
    this.object.visible = false
  }

  show(pose?: GliderPose) {
    if (pose && !this.target) {
      this.tilt.scale.set(.22, 1, .64)
      this.tilt.rotation.set(-pose.pitch, 0, pose.bank)
    }
    this.target = pose
    this.object.visible = pose !== undefined
  }

  update(dt: number) {
    const pose = this.target
    if (!pose) return
    const ease = -Math.expm1(-dt * 15)
    this.tilt.rotation.x += (-pose.pitch - this.tilt.rotation.x) * ease
    this.tilt.rotation.z += (pose.bank - this.tilt.rotation.z) * ease
    this.tilt.scale.x += (1 - this.tilt.scale.x) * ease
    this.tilt.scale.z += (1 - this.tilt.scale.z) * ease
  }

  dispose() { this.wing.dispose() }
}
