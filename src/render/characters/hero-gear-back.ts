import { Group, Vector3 } from 'three'
import { bodyGearVariant } from '../../characters/body-gear-catalog'
import { capeTargetName } from './cape-motion'
import { softBackCut } from './fitted-wear'
import { backGear, hasBackStraps } from './gear-mesh'
import type { HeroGearRig } from './hero-gear-rig'
import { PixelMesh } from './pixel-mesh'
import { fitTailoredBack, isTailoredBack } from './tailored-back'
import { attachBackStraps } from './hero-gear-straps'
import { chestPivotHeight } from './rig-dimensions'

export function attachHeroBack(rig: HeroGearRig) {
  const { back: gear, chest, leftShoulder, rightShoulder } = rig.appearance.gear
  if (!gear.piece) return
  const area = rig.bounds(['Oberkoerper'], 1.07, 1.27)
  if (!area) return
  const size = area.getSize(new Vector3()), center = area.getCenter(new Vector3())
  const width = Math.min(size.x, 2 * rig.joints.getObjectByName('Arm_right')!.position.x) + .014
  const depth = size.z + .02
  const cut = bodyGearVariant('back', gear.piece)?.id ?? softBackCut(gear)
  const piece = isTailoredBack(cut) ? fitTailoredBack(cut, gear, chest, width, depth,
    [!!rightShoulder.piece, !!leftShoulder.piece], false) : undefined
  const pixel = new PixelMesh()
  if (!piece) backGear(pixel, gear, width, depth, rig.anatomy, false)
  const model = piece ?? pixel.mesh()
  const position = model.geometry.getAttribute('position')
  // The travelling cloak reaches the thighs. The pelt has a wider, scalloped hem; packs keep their straps high.
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    if (z >= 0) continue
    const fall = Math.max(0, 1.25 - y)
    if (gear.piece === 1) position.setY(i, y - fall * .40)
    else if (gear.piece === 5) position.setXYZ(i, x * (1 + fall * .38), y - fall * (.23 + .10 * Math.cos(x * 44)), z - fall * .055)
    else if (gear.piece === 2) position.setXYZ(i, x * .91, y + fall * .16, z)
    else if (gear.piece === 6) position.setXYZ(i, x * .82, y - fall * .16, z)
  }
  if (['ox', 'satyr', 'lynx', 'kobold', 'scale'].includes(rig.anatomy)) {
    const root = rig.anatomy === 'scale' ? 1.17 : .97
    model.geometry.computeBoundingBox()
    const bottom = model.geometry.boundingBox!.min.y
    for (let i = 0; i < position.count; i++) {
      const t = Math.max(0, 1 - Math.abs(position.getX(i)) / (width * .34))
      const lift = cut === 'shortCape' ? Math.max(0, root - position.getY(i)) * t * t * (3 - 2 * t)
        : Math.max(0, root - bottom) * Math.max(0, (1.29 - position.getY(i)) / (1.29 - bottom))
      if (position.getZ(i) < 0) position.setY(i, position.getY(i) + lift)
    }
  }
  for (let i = 0; i < position.count; i++) {
    const rear = -depth / 2, z = position.getZ(i)
    if (z < rear) position.setZ(i, rear + (z - rear) * (piece ? .73 : .50))
  }
  model.geometry.computeVertexNormals()
  model.geometry.computeBoundingSphere()
  model.position.set(0, -chestPivotHeight, center.z)
  rig.mount('back', 'Oberkoerper', model)
  if (hasBackStraps(gear.piece)) attachBackStraps(rig, width, depth)
  if (cut === 'shortCape') {
    const target = new Group()
    target.name = capeTargetName
    rig.joints.getObjectByName('Oberkoerper')!.add(target)
  }
}
