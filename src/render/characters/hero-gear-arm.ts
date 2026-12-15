import { loft } from 'slop3.js/geometry/loft'
import { Vector3 } from 'three'
import { dyes } from '../../characters/catalog'
import { shoulderCatalog } from '../../characters/shoulder-catalog'
import { pairedSlot } from '../../characters/wardrobe'
import type { Vec3 } from '../../world/grid'
import { isSoftShoulder } from './fitted-shoulders'
import { gearPart } from './gear-mesh'
import type { HeroGearRig } from './hero-gear-rig'
import { PixelMesh, shade } from './pixel-mesh'

/** Seat the armored plate against a shaped leather pad which follows the slope of the deltoid. */
function shoulder(rig: HeroGearRig, side: number, label: string, pivotX: number) {
  const slot = pairedSlot('shoulders', side), gear = rig.appearance.gear[slot]
  if (!gear.piece) return
  const joint = 'Arm_' + label, joints = [joint, 'Oberkoerper']
  const area = rig.bounds(joints, 1.208, 1.44, x => Math.abs(x - pivotX) < .102)
  const cap = rig.bounds(joints, 1.208, 1.44, x => Math.abs(x - pivotX) < .025)
  if (!area || !cap) return
  const size = area.getSize(new Vector3()), centre = area.getCenter(new Vector3())
  const soft = isSoftShoulder(shoulderCatalog[gear.piece - 1].kind)
  const width = Math.max(.11, size.x + .023), depth = size.z + .025
  const height = soft ? .15 : .105
  const at: Vec3 = [0, 0, 0]
  const dimensions: Vec3 = soft ? [width * 1.23, height, depth * 1.19] : [width * .71, height, depth * .35]
  const cut = new PixelMesh()
  gearPart(cut, slot, gear, at, dimensions, rig.anatomy)
  const armor = cut.mesh()
  let worn = armor
  if (!soft) {
    const padding = new PixelMesh()
    const pad = loft([
      { y: -.057, radius: [width * .53, depth * .51], swatch: 0 },
      { y: -.042, radius: [width * .55, depth * .52], swatch: 1 },
      { y: .012, radius: [width * .52, depth * .5], swatch: 1 },
      { y: .045, radius: [width * .39, depth * .4], swatch: 1 },
      { y: .064, radius: [0, 0] },
    ], 16)
    padding.sculpt(pad, at, [1, 1, 1], [dyes[gear.trim][1], shade(dyes[gear.primary][1], .64)], 'leather', true)
    worn = padding.mesh()
    armor.position.x = side * width * .23
    armor.rotation.y = side * 1.03
    armor.userData.gearSlot = slot
    worn.add(armor)
  }
  worn.position.set(0, cap.max.y - 1.278 - .047, centre.z)
  worn.rotation.z = -side * .26
  rig.mount(slot, joint, worn)
}

/** Wrap the selected cuff around the measured forearm, then attach both pieces to their own joints. */
export function attachArmGear(rig: HeroGearRig, side: number) {
  const label = side > 0 ? 'right' : 'left'
  const pivotX = rig.joints.getObjectByName('Arm_' + label)!.position.x
  shoulder(rig, side, label, pivotX)
  const slot = pairedSlot('wrists', side), gear = rig.appearance.gear[slot]
  if (!gear.piece) return
  const joint = 'Unterarm_' + label, area = rig.bounds([joint], .943, 1.008)
  if (!area) return
  const size = area.getSize(new Vector3()), centre = area.getCenter(new Vector3()), mesh = new PixelMesh()
  gearPart(mesh, slot, gear, [0, 0, 0], [size.x + .012, .104, size.z + .012], rig.anatomy)
  const worn = mesh.mesh()
  worn.position.set(centre.x - pivotX, -.070, centre.z)
  rig.mount(slot, joint, worn)
}
