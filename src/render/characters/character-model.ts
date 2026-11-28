import { Bone, Box3, Group, Mesh, SkinnedMesh } from 'three'
import type { Object3D } from 'three'
import type { Appearance } from '../../characters/appearance'
import { baseClothingColors } from '../../characters/base-clothing'
import { bodyGearVariant } from '../../characters/body-gear-catalog'
import { folk, skinColors } from '../../characters/catalog'
import type { FolkId } from '../../characters/catalog'
import { pairedSlot } from '../../characters/wardrobe'
import { beastFur, beastProfile } from './beast-profile'
import { characterBuild } from './character-build'
import { capeTargetName } from './cape-motion'
import type { CharacterBuild } from './character-build'
import { backGear, gearPart, handSurface, headGear, sleeveGear } from './gear-mesh'
import { characterHead } from './head'
import { armSwatches, handWristY } from './hand-surfaces'
import { folkMeshes } from './folk-mesh-data'
import { handMeshes } from './hand-mesh-data'
import { PixelMesh, shade } from './pixel-mesh'
import { portraitMeshes } from './portrait-mesh-data'
import { armElbowY, chestPivotHeight, hipsHeight, legSideOffset, lowerLegLength, outsoleCenterZ, outsoleDepth, upperLegLength } from './rig-dimensions'
import { wearTrailBoot } from './trail-boot'
import { isTailoredChest } from './tailored-chest'
import { fitTailoredBack, isTailoredBack } from './tailored-back'
import { fitWaist, isTailoredWaist } from './tailored-waist'
import { fitCalf, fitClovenHoof, fitLegCloth, fitLegProtection, isTailoredLeg } from './tailored-leg'
import { attachLongSleeve, wearsLongSleeves } from './tailored-sleeve'
import { wearBaseCloth } from './wardrobe-cloth'
import { portraitSkin } from './portrait-relief'
import { graveSkin } from './grave-profile'
import { stoneColors } from './spore-stone-profile'
import { finishOf, isSoftPiece, softBackCut } from './fitted-wear'
import { wearUpperArm } from './fitted-torso'
import { coversCalf, wearBareFoot, wearSoftShoe } from './fitted-legs'
import { dyes } from '../../characters/catalog'

type BodyColors = ReturnType<typeof baseClothingColors> & { skin: number }

function joint(parent: Object3D, name: string, x = 0, y = 0, z = 0) {
  const group = new Group()
  group.name = name
  group.position.set(x, y, z)
  parent.add(group)
  return group
}

function armBone(parent: Object3D, name: string, x: number, y: number) {
  const bone = new Bone()
  bone.name = name
  bone.position.set(x, y, 0)
  parent.add(bone)
  return bone
}

function bodyParts(body: Group, upperBody: Group, { gear }: Appearance, build: CharacterBuild, colors: BodyColors, anatomy: FolkId) {
  const { shoulders, chestDepth, waistDepth, hips, neck } = build
  const { chest, waist, back } = gear
  const { skin, shirt, trousers } = colors
  const torso = new PixelMesh()
  // Soft chest pieces are fitted tunics themselves; plate pieces sit over the plain shirt.
  if (!chest.piece || (!isSoftPiece(chest) && !isTailoredChest(bodyGearVariant('chest', chest.piece)?.id))) {
    wearBaseCloth(torso, 'tunic', [0, 1.111, .006], [Math.max(build.chest, shoulders * .98), .413, chestDepth], shirt)
  }
  const fittedNeck = anatomy === 'human' || anatomy === 'elf' || anatomy === 'tusk' || anatomy === 'troll'
    || anatomy === 'dwarf' || anatomy === 'gnome' || anatomy === 'reef' || anatomy === 'scale'
    || anatomy === 'spore' || anatomy === 'stone' || anatomy === 'star' || anatomy === 'satyr'
  const beast = beastProfile(anatomy)
  if (beast) {
    torso.sculpt(beast.lynx ? folkMeshes.lynxNeck : folkMeshes.beastNeck, [0, 1.392, 0], [neck * (beast.lynx ? 1.06 : 1), .205, chestDepth * .75],
      beastFur(skin, beast), 'hair', true, true)
  } else if (anatomy === 'ox') {
    torso.sculpt(folkMeshes.oxNeck, [0, 1.362, 0], [neck * 1.27, .218, chestDepth * .85],
      [skin, shade(skin, 1.065), shade(skin, .89)], 'skin', true, true)
  } else if (anatomy === 'human') {
    torso.sculpt(folkMeshes.graveNeck, [0, 1.378, -.008], [neck * .98, .205, chestDepth * .66],
      portraitSkin(skin), 'skin', true, true)
  } else if (anatomy === 'bone') {
    torso.sculpt(folkMeshes.graveNeck, [0, 1.380, 0], [neck, .212, chestDepth * .69],
      graveSkin(skin), 'skin', true, true)
  } else {
    torso.sculpt(fittedNeck ? portraitMeshes.humanNeck : portraitMeshes.neck, [0, fittedNeck ? 1.378 : 1.356, 0],
      [neck * (anatomy === 'stone' ? 1.08 : 1), fittedNeck ? .197 : .153, chestDepth * .66],
      anatomy === 'stone' ? stoneColors(skin) : [skin, skin], 'skin', true)
  }
  gearPart(torso, 'chest', chest, [0, 1.116, .008], [build.chest, .394, chestDepth + .022], anatomy)
  const backCut = bodyGearVariant('back', back.piece)?.id ?? softBackCut(back)
  const textile = isTailoredBack(backCut)
    ? fitTailoredBack(backCut, back, chest, Math.max(build.chest, shoulders * .92), chestDepth,
      [Boolean(gear.rightShoulder.piece), Boolean(gear.leftShoulder.piece)])
    : undefined
  if (!textile) backGear(torso, back, build.chest, chestDepth, anatomy)
  const torsoMesh = torso.mesh()
  torsoMesh.position.y = -chestPivotHeight
  upperBody.add(torsoMesh)
  if (textile) {
    textile.position.y = -chestPivotHeight
    upperBody.add(textile)
    if (backCut === 'shortCape') joint(upperBody, capeTargetName)
  }

  const pelvis = new PixelMesh()
  wearBaseCloth(pelvis, 'hips', [0, .876, .007], [hips, .117, waistDepth * 1.14], trousers)
  const waistCut = bodyGearVariant('waist', waist.piece)?.id
  if (!isTailoredWaist(waistCut)) gearPart(pelvis, 'waist', waist, [0, .935, .007], [build.waist + .027, .094, waistDepth * 1.11], anatomy)
  body.add(pelvis.mesh())
  if (isTailoredWaist(waistCut)) body.add(...fitWaist(waistCut, waist, chest, build))
}

function armParts(body: Group, appearance: Appearance, side: number, label: string, shoulder: number, size: number, { skin, shirt }: BodyColors, anatomy: FolkId) {
  const { gear } = appearance
  const shoulderSlot = pairedSlot('shoulders', side)
  const wristSlot = pairedSlot('wrists', side)
  const handSlot = pairedSlot('hands', side)
  const arm = armBone(body, `Arm_${label}`, side * shoulder, 1.278 - chestPivotHeight)
  const forearm = armBone(arm, `Unterarm_${label}`, 0, armElbowY)
  arm.rotation.z = side * .085
  const upper = new PixelMesh()
  const lower = new PixelMesh()
  const long = wearsLongSleeves(gear.chest)
  if (!long) {
    wearUpperArm(upper, size, skin)
    sleeveGear(upper, gear.chest, size)
    lower.sculpt(handMeshes.forearm, [0, 0, 0], [size, 1, size], armSwatches(skin), 'skin', true)
  }
  gearPart(upper, shoulderSlot, gear[shoulderSlot], [side * .028, -.004, 0], [.222 * size, .162, .238 * size], anatomy)
  gearPart(lower, wristSlot, gear[wristSlot], [0, -.079, 0], [.167 * size, .118, .185 * size], anatomy)
  if (!long || gear[shoulderSlot].piece) arm.add(upper.mesh())
  if (!long || gear[wristSlot].piece) forearm.add(lower.mesh())
  if (long) attachLongSleeve(arm, forearm, gear.chest, gear[wristSlot], shirt, size, side, label)
  const hand = new PixelMesh()
  handSurface(hand, handSlot, gear[handSlot], skin, size, anatomy)
  joint(forearm, `Hand_${label}`, 0, handWristY).add(hand.mesh())
}

function legParts(body: Group, { gear }: Appearance, side: number, label: string, hips: number, size: number, { skin, trousers }: BodyColors, anatomy: FolkId) {
  const leg = joint(body, `Bein_${label}`, side * hips * legSideOffset, hipsHeight)
  const shin = joint(leg, `Stiefel_${label}`, 0, -upperLegLength)
  const knee = joint(shin, `Knie_${label}`)
  const ankle = joint(shin, `Fuss_${label}`, 0, -lowerLegLength)
  const thigh = new PixelMesh(), calf = new PixelMesh(), foot = new PixelMesh()
  const legSlot = pairedSlot('legs', side), footSlot = pairedSlot('feet', side)
  const legGear = gear[legSlot], footGear = gear[footSlot]
  const cut = bodyGearVariant('legs', legGear.piece)?.id
  const softLegs = isSoftPiece(legGear)
  const legColor = softLegs ? dyes[legGear.primary][1] : trousers
  fitLegCloth(thigh, calf, size, legColor, softLegs ? finishOf(legGear) : 'cloth')
  if (isTailoredLeg(cut)) {
    const cup = new PixelMesh()
    fitLegProtection(thigh, cup, calf, cut, legGear, size, side)
    knee.add(cup.mesh())
  } else if (!softLegs) gearPart(thigh, legSlot, legGear, [0, legGear.piece === 6 ? -.132 : -.165, .003],
    [.222 * size, legGear.piece === 6 ? .288 : .386, .24 * size], anatomy)
  const hoof = anatomy === 'ox' || anatomy === 'satyr'
  const trouserCalf = softLegs && coversCalf(legGear)
  if (wearTrailBoot(calf, foot, footGear, size, anatomy, side)) {
    // The boot shaft covers the calf.
  } else if (!hoof && (!footGear.piece || isSoftPiece(footGear))) {
    fitCalf(calf, size, trouserCalf ? legColor : skin, false, trouserCalf ? finishOf(legGear) : 'skin')
    if (footGear.piece) wearSoftShoe(calf, foot, footGear, size, skin)
    else wearBareFoot(foot, size, skin)
  } else {
    fitCalf(calf, size, trouserCalf ? legColor : skin, hoof && !trouserCalf, trouserCalf ? finishOf(legGear) : undefined)
    const sandal = footGear.piece === 6 || bodyGearVariant('feet', footGear.piece)?.id === 'strapSandal'
    if (hoof && !footGear.piece) fitClovenHoof(foot, size, skin)
    else foot.box(0, -.352, .043, .19 * size, .167, .252 * size, hoof ? shade(skin, .41) : skin, 'skin')
    gearPart(foot, footSlot, footGear, [0, sandal ? -.359 : -.261, .035],
      [.213 * size, sandal ? .137 : .292, .276 * size], anatomy)
    if (footGear.piece) foot.box(0, -.413, outsoleCenterZ, .223 * size, .046, outsoleDepth * size, 0x302c33)
  }
  leg.add(thigh.mesh())
  shin.add(calf.mesh())
  const footMesh = foot.mesh()
  footMesh.position.y = lowerLegLength
  ankle.add(footMesh)
}

/** Build the character using the joints shared with the locomotion clips. */
export function characterModel(appearance: Appearance) {
  const { features: f, gear } = appearance
  const origin = folk[f.folk]
  const build = characterBuild(f)
  const colors = { ...baseClothingColors(appearance), skin: skinColors[f.skin][1] }
  const root = new Group()
  root.scale.setScalar(build.scale)
  const body = joint(root, 'Koerper')
  const upperBody = joint(body, 'Oberkoerper', 0, chestPivotHeight)
  const head = characterHead(appearance)
  headGear(head, gear.head)
  const headJoint = joint(upperBody, 'Kopf', 0, 1.392 - chestPivotHeight)
  headJoint.add(head.mesh.mesh())
  if (head.hairMesh) headJoint.add(head.hairMesh)
  if (head.eyeMesh) headJoint.add(head.eyeMesh)
  if (head.gillMesh) headJoint.add(head.gillMesh)
  bodyParts(body, upperBody, appearance, build, colors, origin.anatomy)
  for (const [side, label] of [[-1, 'left'], [1, 'right']] as const) {
    armParts(upperBody, appearance, side, label, build.shoulders / 2 + .065 * build.arm, build.arm, colors, origin.anatomy)
    legParts(body, appearance, side, label, build.hips, build.leg, colors, origin.anatomy)
  }
  return root
}

export const characterBounds = (model: Object3D) => new Box3().setFromObject(model)

/** Release the unique mesh buffers while retaining the shared vertex-color material. */
export function disposeCharacter(model: Group) {
  model.traverse(object => {
    if (object instanceof Mesh) object.geometry.dispose()
    if (object instanceof SkinnedMesh) object.skeleton.dispose()
  })
}
