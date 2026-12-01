import { Mesh, Raycaster, Vector3 } from 'three'
import { dyes } from '../../characters/catalog'
import type { Vec3 } from '../../world/grid'
import type { HeroGearRig } from './hero-gear-rig'
import { PixelMesh, shade } from './pixel-mesh'
import { chestPivotHeight } from './rig-dimensions'
import { sweep } from './sweep'
import type { Station } from './sweep'

/** Trace a leather harness over the dressed chest and over each shoulder to the fastener on the back. */
export function attachBackStraps(rig: HeroGearRig, width: number, depth: number) {
  const mesh = new PixelMesh(), { back } = rig.appearance.gear
  const shell: Mesh[] = [rig.body]
  rig.joints.traverse(part => { if (part instanceof Mesh && part.userData.gearSlot === 'chest') shell.push(part) })
  rig.body.parent!.updateMatrixWorld(true)
  const from = new Vector3(), forward = new Vector3(0, 0, -1), ray = new Raycaster()
  const joint = 'Oberkoerper'
  for (const sign of [-1, 1]) {
    const x = width * .295 * sign
    const cap = rig.bounds([joint, sign > 0 ? 'Arm_right' : 'Arm_left'], 1.24, 1.42,
      (px, _y, z) => Math.abs(px - x) < .043 && Math.abs(z) < depth * .49)
    const top = (cap?.max.y ?? 1.30) + .008
    const surface = (px: number, y: number) => {
      ray.set(rig.body.localToWorld(from.set(px, y, 1)), forward)
      const [hit] = ray.intersectObjects(shell, false)
      return hit ? rig.body.worldToLocal(hit.point).z + .005 : depth * .46
    }
    const stations: Station[] = []
    const add = (center: Vec3, facing: Vec3, width: number, swatch = 0) => stations.push({ center, facing, width, thickness: .004, swatch })
    const strap = width * .027 + .005
    const front = (y: number, offset: number, width: number, swatch = 0) => {
      const px = x * offset
      add([px, y, surface(px, y)], [0, 0, 1], width, swatch)
    }
    front(1.02, 1.34, strap * .65)
    front(1.07, 1.18, strap)
    front(1.125, 1.02, strap * 1.16, 1)
    front(1.137, 1.02, strap * 1.16)
    front(1.20, .98, strap)
    front(Math.max(1.215, top - .052), 1, strap)
    add([x, top, .017], [0, 1, 0], strap)
    add([x * .99, top - .025, -depth * .32], [0, .7, -.7], strap)
    add([x * .90, 1.23, -depth * .53], [0, 0, -1], strap)
    add([x * .78, 1.16, -depth * .61], [0, 0, -1], strap)
    mesh.sculpt(sweep(stations), [0, 0, 0], [1, 1, 1], [shade(dyes[back.primary][1], .60), dyes[back.trim][1]], 'leather', true)
  }
  const straps = mesh.mesh()
  straps.position.y = -chestPivotHeight
  rig.mount('back', joint, straps)
}
