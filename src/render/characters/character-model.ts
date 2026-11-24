import { Box3, Group, Mesh } from 'three'
import type { Appearance } from '../../characters/appearance'
import { bodyGearVariant } from '../../characters/body-gear-catalog'
import { folk, skinColors } from '../../characters/catalog'
import type { FolkId } from '../../characters/catalog'
import { pairedSlot } from '../../characters/wardrobe'
import { backGear, gearPart, headGear, sleeveGear } from './gear-mesh'
import { characterHead } from './head'
import { PixelMesh, shade } from './pixel-mesh'

const builds = [
  [.83, .86, .83], [.9, .85, .94], [1, 1, 1], [1.12, .93, 1.05],
  [1.22, 1.15, 1.03], [1.11, 1.32, 1.16], [1.23, 1.23, 1.22], [.92, .91, .82],
] as const
const stature = [.91, .95, 1, 1.035, 1.075]
const underclothes = 0x4b4547
const underpants = 0x3c3946

function joint(parent: Group, name: string, x = 0, y = 0, z = 0) {
  const group = new Group()
  group.name = name
  group.position.set(x, y, z)
  parent.add(group)
  return group
}

function bodyParts(body: Group, appearance: Appearance, width: number, depth: number, hips: number, skin: number, anatomy: FolkId) {
  const { chest, waist, back } = appearance.gear
  const torso = new PixelMesh()
  torso.box(0, 1.113, 0, width * .93, .39, depth * .95, skin)
  torso.box(0, 1.186, .005, width * .98, .207, depth, chest.piece ? skin : underclothes)
  torso.box(0, .947, 0, width * hips, .223, depth * .9, chest.piece ? skin : underclothes)
  torso.box(0, .874, .007, width * hips, .118, depth * .968, underpants)
  torso.box(0, 1.351, 0, width * .39, .143, depth * .64, skin)
  gearPart(torso, 'chest', chest, [0, 1.115, .002], [width, .392, depth + .018], anatomy)
  gearPart(torso, 'waist', waist, [0, .873, .007], [width * hips + .023, .105, depth * 1.02], anatomy)
  backGear(torso, back, width, depth, anatomy)
  body.add(torso.mesh())
}

function armParts(body: Group, appearance: Appearance, side: number, label: string, shoulder: number, size: number, skin: number, anatomy: FolkId) {
  const { gear } = appearance
  const shoulderSlot = pairedSlot('shoulders', side)
  const wristSlot = pairedSlot('wrists', side)
  const handSlot = pairedSlot('hands', side)
  const arm = joint(body, `Arm_${label}`, side * shoulder, 1.278)
  const forearm = joint(arm, `Unterarm_${label}`, 0, -.23)
  arm.rotation.z = side * .085
  const upper = new PixelMesh()
  const lower = new PixelMesh()
  upper.box(0, -.105, 0, .149 * size, .243, .169 * size, skin)
  sleeveGear(upper, gear.chest, size)
  gearPart(upper, shoulderSlot, gear[shoulderSlot], [side * .028, -.004, 0], [.222 * size, .162, .238 * size], anatomy)
  lower.box(0, -.067, 0, .145 * size, .144, .168 * size, shade(skin, .91))
  lower.box(0, -.174, .008, .138 * size, .121, .165 * size, skin)
  gearPart(lower, wristSlot, gear[wristSlot], [0, -.079, 0], [.167 * size, .118, .185 * size], anatomy)
  gearPart(lower, handSlot, gear[handSlot], [0, -.177, .012], [.164 * size, .105, .186 * size], anatomy)
  arm.add(upper.mesh())
  forearm.add(lower.mesh())
}

function legParts(body: Group, { gear }: Appearance, side: number, label: string, hips: number, size: number, skin: number, anatomy: FolkId) {
  const leg = joint(body, `Bein_${label}`, side * hips * .254, .828)
  const shin = joint(leg, `Stiefel_${label}`, 0, -.391)
  const thigh = new PixelMesh(), foot = new PixelMesh()
  const legSlot = pairedSlot('legs', side), footSlot = pairedSlot('feet', side)
  const legGear = gear[legSlot], footGear = gear[footSlot]
  const sandal = footGear.piece === 6 || bodyGearVariant('feet', footGear.piece)?.id === 'strapSandal'
  thigh.box(0, -.169, 0, .212 * size, .416, .211 * size, underpants)
  gearPart(thigh, legSlot, legGear, [0, legGear.piece === 6 ? -.132 : -.165, .003],
    [.222 * size, legGear.piece === 6 ? .288 : .386, .24 * size], anatomy)
  foot.box(0, -.129, 0, .177 * size, .276, .178 * size, skin)
  const hoof = anatomy === 'ox' || anatomy === 'satyr'
  foot.box(0, -.352, .043, .19 * size, .167, .252 * size, hoof ? shade(skin, .41) : skin)
  if (hoof && !footGear.piece) foot.pixel(0, -.367, .043 + .126 * size + .001, .018, .14, shade(skin, .15))
  gearPart(foot, footSlot, footGear, [0, sandal ? -.359 : -.261, .035],
    [.213 * size, sandal ? .137 : .292, .276 * size], anatomy)
  if (footGear.piece) foot.box(0, -.413, .039, .223 * size, .046, .31 * size, 0x302c33)
  leg.add(thigh.mesh())
  shin.add(foot.mesh())
}

/** Build a reusable rigid character rig with the same joints as the locomotion clips. */
export function characterModel(appearance: Appearance) {
  const { features: f, gear } = appearance
  const origin = folk[f.folk]
  const [buildWidth, buildDepth, limb] = builds[f.body]
  const hips = f.presentation === 1 ? 1.018 : .934
  const width = .425 * buildWidth * origin.width * (f.presentation === 0 ? 1.055 : 1)
  const depth = .292 * buildDepth
  const limbWidth = limb * Math.sqrt(origin.width)
  const skin = skinColors[f.skin][1]
  const root = new Group()
  root.scale.setScalar(origin.scale * stature[f.height])
  const body = joint(root, 'Koerper')
  const head = characterHead(appearance)
  headGear(head, gear.head)
  joint(body, 'Kopf', 0, 1.392).add(head.mesh.mesh())
  bodyParts(body, appearance, width, depth, hips, skin, origin.anatomy)
  for (const [side, label] of [[-1, 'left'], [1, 'right']] as const) {
    armParts(body, appearance, side, label, width / 2 + .098 * limbWidth, limbWidth, skin, origin.anatomy)
    legParts(body, appearance, side, label, width * hips, limbWidth, skin, origin.anatomy)
  }
  return root
}

export const characterBounds = (model: Group) => new Box3().setFromObject(model)

/** Release the unique mesh buffers while retaining the shared vertex-color material. */
export function disposeCharacter(model: Group) {
  model.traverse(object => { if (object instanceof Mesh) object.geometry.dispose() })
}
