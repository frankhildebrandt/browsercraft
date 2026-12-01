import { bodyGearVariant } from '../../characters/body-gear-catalog'
import { dyes } from '../../characters/catalog'
import type { FolkId } from '../../characters/catalog'
import { gearMirror, wardrobe } from '../../characters/wardrobe'
import type { Gear, GearSlot } from '../../characters/wardrobe'
import type { Vec3 } from '../../world/grid'
import type { HeadwearFit } from './tailored-headwear'
import type { PixelMesh } from './pixel-mesh'
import { shade } from './pixel-mesh'
import { pixelPattern } from './gear-pattern'
import { ArmorFit, isArmor } from './armor-fit'
import { headArmor } from './armor-head'
import { armSwatches, handTemplate, wearGripGlove } from './hand-surfaces'
import type { HandPose } from './hand-surfaces'
import { footArmor, handArmor, legArmor, wristArmor } from './armor-limbs'
import { backArmor, waistArmor } from './armor-torso'
import { folkChest, folkFitting } from './folk-armor'
import { folkArmorStyles } from './folk-armor-styles'
import { fitHeadwear } from './headwear-models'
import { wearGearVariant } from './gear-variants'
import { wearShoulders } from './shoulder-wear'
import { isSoftPiece, wearCuff, wearGloveCuff } from './fitted-wear'
import { wearBelt, wearShortSleeve, wearTunic } from './fitted-torso'
import { wearSoftHeadwear } from './fitted-headwear'

const cuts = [
  [1, .89, 1], [1, .94, 1.025], [1.09, .98, 1.08], [1.12, 1, 1.16], [1.15, 1.08, 1.23], [1.04, .77, 1.01],
] as const

function edge(mesh: PixelMesh, gear: Gear, [x, y, z]: Vec3, [w, h, d]: Vec3) {
  const primary = dyes[gear.primary][1], trim = dyes[gear.trim][1]
  if (gear.piece === 1) {
    mesh.box(x - w * .14, y - h * .33, z, w * .69, h * .21, d * 1.025, shade(primary, .65))
  } else if (gear.piece === 2) {
    mesh.box(x - w * .29, y + h * .39, z, w * .37, h * .28, d * 1.04, shade(primary, .73))
    mesh.box(x - w * .32, y + h * .44, z + d * .535, w * .12, h * .11, d * .09, trim)
  } else if (gear.piece === 5) {
    for (let i = -2; i <= 2; i++) mesh.box(x + i * w * .202, y + h * .47, z, w * .205,
      h * (.26 + (i % 2) * .10), d * .96, shade(trim, 1 + (i % 2) * .21))
  } else {
    for (let i = -2; i <= 2; i++) mesh.box(x + i * w * .156, y - h * .56, z, w * .112,
      h * (.25 - Math.abs(i) * .04), d * .55, shade(trim, .65 + Math.abs(i) * .16))
  }
}

/** Apply the same textile pattern and dye channels to every equipment slot. */
function gearPanel(mesh: PixelMesh, gear: Gear, position: Vec3, dimensions: Vec3, direction: 1 | -1 = 1) {
  if (!gear.piece) return
  const [x, y, z] = position
  const [w0, h0, d0] = dimensions
  const [width, height, depth] = cuts[gear.piece - 1]
  const w = w0 * width, h = h0 * height, d = d0 * depth
  const color = dyes[gear.primary][1]
  mesh.box(x, y, z, w, h, d, color, 'cloth')
  edge(mesh, gear, position, [w, h, d])
  pixelPattern(mesh, gear, [x, y, z + direction * (d / 2 + .001)], w, h, direction, 'cloth')
  if (direction === 1) pixelPattern(mesh, gear, [x, y, z - d / 2 - .001], w, h, -1, 'cloth')
}

const guards = {
  wrists: wristArmor, hands: handArmor, waist: waistArmor, legs: legArmor, feet: footArmor, back: backArmor,
}

const fittings = {
  wrists: [.22, .91, 1.22], hands: [.17, .87, .99], waist: [0, 1.19, 1.23], legs: [-.28, .86, 1.28],
  feet: [.14, .90, .93], back: [.14, .94, 1.31],
} as const

export function gearPart(mesh: PixelMesh, slot: Exclude<GearSlot, 'head'>, gear: Gear, position: Vec3,
  dimensions: Vec3, folk: FolkId, direction: 1 | -1 = 1) {
  const style = folkArmorStyles[folk]
  const { category } = wardrobe[slot]
  const mirror = gearMirror(slot)
  if (category === 'shoulders') return wearShoulders(mesh, gear, position, dimensions, style, mirror)
  if (wearGearVariant(mesh, category, gear, position, dimensions, mirror, direction, style.finish)) return
  if (isSoftPiece(gear)) {
    if (category === 'wrists') return wearCuff(mesh, gear, position, dimensions)
    if (category === 'chest') return wearTunic(mesh, gear, position, dimensions)
    if (category === 'waist') return wearBelt(mesh, gear, position, dimensions)
    if (category === 'hands') return wearGloveCuff(mesh, gear, position, dimensions)
  }
  if (!isArmor(gear)) return gearPanel(mesh, gear, position, dimensions, direction)
  const fit = new ArmorFit(mesh, gear, position, dimensions, { facing: direction, finish: style.finish })
  if (category === 'chest') return folkChest(fit, folk, style)
  guards[category](fit)
  const [rise, lightDepth, heavyDepth] = fittings[category]
  folkFitting(fit, style, rise, fit.heavy ? heavyDepth : lightDepth)
}

/** Fit a hand to the same wrist frame in the character rig and the viewmodel. */
export function handSurface(mesh: PixelMesh, slot: Extract<GearSlot, 'leftHand' | 'rightHand'>, gear: Gear, skin: number, size: number, folk: FolkId, pose: HandPose = 'rest') {
  const side = gearMirror(slot)
  if (bodyGearVariant('hands', gear.piece)?.id === 'gripGlove') {
    const fit = new ArmorFit(mesh, gear, [0, -.053, .012 * size], [.164 * size, .105, .186 * size], { mirror: side, finish: 'matte' })
    wearGripGlove(fit, pose)
    return
  }
  const covered = gear.piece === 2 || gear.piece === 5
  mesh.sculpt(handTemplate(pose), [0, 0, 0], [side * size, 1, size],
    armSwatches(covered ? dyes[gear.primary][1] : skin), covered ? 'leather' : 'skin', true)
  gearPart(mesh, slot, gear, [0, -.044, .003 * size], [.128 * size, .079, .110 * size], folk)
}

/** Short sleeves of the chest piece; palm-fibre tops (piece 6) are cut almost sleeveless. */
export function sleeveGear(mesh: PixelMesh, gear: Gear, size: number) {
  const variant = bodyGearVariant('chest', gear.piece)
  if (variant?.id === 'huntingVest') return
  wearShortSleeve(mesh, gear, size, gear.piece === 6 ? .06 : isArmor(gear) || variant ? .2 : .15)
}

const headwear = [
  [1.00, .087, 1.01], [1.02, .101, 1.01], [1.06, .126, 1.06],
  [1.05, .146, 1.04], [1.03, .150, 1.07], [1.09, .073, 1.07],
] as const

export function headGear(head: HeadwearFit, gear: Gear) {
  if (!gear.piece) return
  if (fitHeadwear(head, gear)) return
  if (isArmor(gear)) return headArmor(head, gear)
  if (isSoftPiece(gear)) return wearSoftHeadwear(head, gear)
  const { mesh, width: w, height: h, depth: d, anatomy } = head
  const y = h * (anatomy === 'spore' ? 1.3 : .987)
  const [width, height, depth] = headwear[gear.piece - 1]
  const trim = dyes[gear.trim][1]
  gearPanel(mesh, gear, [0, y + height * .39, 0], [w * width, height, d * depth + .05])
  if (gear.piece === 2) {
    mesh.box(0, y - .004, .017, w * 1.32, .036, d * 1.36, trim)
  } else if (gear.piece === 5) {
    for (const side of [-1, 1]) mesh.box(side * w * .47, y - .06, -.04, .071, .17, d * .86, shade(trim, .75))
  } else if (gear.piece === 6) {
    mesh.box(w * .36, y + .089, .006, .038, .107, .078, trim)
    mesh.box(w * .42, y + .14, .004, .055, .051, .061, shade(trim, 1.22))
  }
}

export function hasBackStraps(piece: number) {
  return [2, 4, 6, 8, 10, 11, 12].includes(piece)
}

export function backGear(mesh: PixelMesh, gear: Gear, width: number, depth: number, folk: FolkId, straps = true) {
  const sizes = [
    [.9, .64, .072], [.71, .34, .16], [.94, .54, .11], [.72, .40, .12], [1.04, .74, .087], [.72, .39, .19],
    [.91, .41, .091], [.74, .39, .17], [.94, .60, .12], [.86, .49, .16], [.81, .70, .10], [.83, .44, .21],
  ]
  if (!gear.piece) return
  const [w, h, d] = sizes[gear.piece - 1]
  const y = 1.26 - h / 2
  gearPart(mesh, 'back', gear, [0, y, -depth / 2 - d * .36], [w * width, h, d], folk, -1)
  if (straps && hasBackStraps(gear.piece)) {
    for (const side of [-1, 1]) mesh.box(side * width * .29, 1.14, .007, .037, .277, depth + .021, dyes[gear.trim][1])
  }
}
