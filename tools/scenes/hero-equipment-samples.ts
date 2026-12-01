import { bodyGearPiece } from '../../src/characters/body-gear-catalog'
import { headwearPiece } from '../../src/characters/headwear-catalog'
import { shoulderPiece } from '../../src/characters/shoulder-catalog'
import { gearMirror, gearSlots } from '../../src/characters/wardrobe'
import type { Gear, GearSlot } from '../../src/characters/wardrobe'
import type { Appearance } from '../../src/characters/appearance'

export const equipmentSets = ['ohne', 'reise', 'platte'] as const
export type EquipmentSet = typeof equipmentSets[number]

const pieces = {
  head: [headwearPiece('brim'), headwearPiece('crest')],
  leftShoulder: [shoulderPiece('mantle'), shoulderPiece('shield')],
  rightShoulder: [shoulderPiece('brooch'), shoulderPiece('crest')],
  chest: [bodyGearPiece('chest', 'huntingVest'), bodyGearPiece('chest', 'bastionCuirass')],
  leftWrist: [bodyGearPiece('wrists', 'wristRibbon'), bodyGearPiece('wrists', 'splitBracer')],
  rightWrist: [bodyGearPiece('wrists', 'buckleCuff'), bodyGearPiece('wrists', 'edgeBracer')],
  leftHand: [bodyGearPiece('hands', 'handWrap'), bodyGearPiece('hands', 'clawGlove')],
  rightHand: [bodyGearPiece('hands', 'gripGlove'), bodyGearPiece('hands', 'sealGlove')],
  waist: [bodyGearPiece('waist', 'pouchBelt'), bodyGearPiece('waist', 'shieldBelt')],
  leftLeg: [bodyGearPiece('legs', 'tiedKnee'), bodyGearPiece('legs', 'ridgeKnee')],
  rightLeg: [bodyGearPiece('legs', 'trailPad'), bodyGearPiece('legs', 'blockKnee')],
  leftFoot: [bodyGearPiece('feet', 'strapSandal'), bodyGearPiece('feet', 'jointBoot')],
  rightFoot: [bodyGearPiece('feet', 'spurBoot'), bodyGearPiece('feet', 'blockBoot')],
  back: [bodyGearPiece('back', 'wovenPack'), bodyGearPiece('back', 'backShield')],
} as const satisfies Record<GearSlot, readonly [number, number]>

const dyeSets = {
  reise: { main: { primary: 19, secondary: 1, trim: 9, pattern: 3 }, right: { primary: 22, secondary: 4, trim: 8, pattern: 5 } },
  platte: { main: { primary: 2, secondary: 13, trim: 9, pattern: 6 }, right: { primary: 20, secondary: 19, trim: 8, pattern: 1 } },
} as const satisfies Record<'reise' | 'platte', Record<'main' | 'right', Omit<Gear, 'piece'>>>

/** Equip a fresh workshop appearance with the travel or plate samples from the editor wardrobe. */
export function equipSamples(appearance: Appearance, set: EquipmentSet, slots: readonly GearSlot[] = gearSlots) {
  if (set === 'ohne') return
  for (const slot of slots) {
    const palette = gearMirror(slot) < 0 ? dyeSets[set].right : dyeSets[set].main
    appearance.gear[slot] = { ...palette, piece: pieces[slot][set === 'reise' ? 0 : 1] }
  }
}
