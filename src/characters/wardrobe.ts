import { baseBodyGear, bodyGearVariant, bodyGearVariants } from './body-gear-catalog'
import type { BodyGearCategory } from './body-gear-catalog'
import { headwearCatalog } from './headwear-catalog'
import { shoulderCatalog, shoulderPiece } from './shoulder-catalog'

export const patterns = ['Naht', 'Querstreifen', 'Schach', 'Rauten', 'Schuppen', 'Flechtband', 'Sparren', 'Sporen'] as const
const materials = ['Stoff', 'Leder', 'Lamellen', 'Platte', 'Fell', 'Geflecht'] as const
const shoulderNames = shoulderCatalog.map(shoulder => shoulder.name)

function bodySlot<C extends BodyGearCategory>(label: string, category: C) {
  return { label, category, pieces: [...baseBodyGear[category], ...bodyGearVariants[category].map(item => item.name)] }
}

// Slot and piece order is part of the ww3 character code.
export const wardrobe = {
  head: { label: 'Kopf', category: 'head', pieces: headwearCatalog.map(headwear => headwear.name) },
  leftShoulder: { label: 'Linke Schulter', category: 'shoulders', pieces: shoulderNames },
  rightShoulder: { label: 'Rechte Schulter', category: 'shoulders', pieces: shoulderNames },
  chest: bodySlot('Oberkörper', 'chest'),
  leftWrist: bodySlot('Linkes Handgelenk', 'wrists'),
  rightWrist: bodySlot('Rechtes Handgelenk', 'wrists'),
  leftHand: bodySlot('Linke Hand', 'hands'),
  rightHand: bodySlot('Rechte Hand', 'hands'),
  waist: bodySlot('Taille', 'waist'),
  leftLeg: bodySlot('Linkes Bein', 'legs'),
  rightLeg: bodySlot('Rechtes Bein', 'legs'),
  leftFoot: bodySlot('Linker Fuß', 'feet'),
  rightFoot: bodySlot('Rechter Fuß', 'feet'),
  back: bodySlot('Rücken', 'back'),
} as const

export type GearSlot = keyof typeof wardrobe
export const gearSlots = Object.keys(wardrobe) as GearSlot[]
export const gearFields = ['piece', 'pattern', 'primary', 'secondary', 'trim'] as const
export type GearField = typeof gearFields[number]
export type Gear = Record<GearField, number>

export const emptyGear = (): Gear => ({ piece: 0, pattern: 0, primary: 0, secondary: 0, trim: 0 })

export const gearPairs = {
  shoulders: ['leftShoulder', 'rightShoulder'], wrists: ['leftWrist', 'rightWrist'], hands: ['leftHand', 'rightHand'],
  legs: ['leftLeg', 'rightLeg'], feet: ['leftFoot', 'rightFoot'],
} as const satisfies Record<string, readonly [GearSlot, GearSlot]>

const rightSlots = new Set<GearSlot>(Object.values(gearPairs).map(pair => pair[1]))

export function pairedSlot<C extends keyof typeof gearPairs>(category: C, side: number): (typeof gearPairs)[C][number] {
  // The character faces +Z, so the viewer-positive side is its left.
  return gearPairs[category][side > 0 ? 0 : 1]
}

export const gearMirror = (slot: GearSlot) => rightSlots.has(slot) ? -1 : 1

// Outfit recipes and the two older code layouts store some pieces as pairs.
export const ww1Slots = ['head', 'leftShoulder', 'chest', 'leftWrist', 'leftHand', 'waist', 'leftLeg', 'leftFoot', 'back'] as const
export const ww2Slots = ['head', 'leftShoulder', 'rightShoulder', 'chest', 'leftWrist', 'leftHand', 'waist', 'leftLeg', 'leftFoot', 'back'] as const

const mantle = shoulderPiece('mantle'), brooch = shoulderPiece('brooch')
const shield = shoulderPiece('shield'), brace = shoulderPiece('brace')

/** Fill only missing sides, retaining how older shoulder pairs handled asymmetry. */
export function expandGearPairs(gear: Record<GearSlot, Gear>) {
  if (!gear.rightShoulder) {
    const shared = gear.leftShoulder
    gear.leftShoulder = { ...shared, piece: shared.piece === shield ? brace : shared.piece }
    gear.rightShoulder = { ...shared, piece: shared.piece === mantle ? brooch : shared.piece }
  }
  for (const [left, right] of Object.values(gearPairs)) gear[right] ??= { ...gear[left] }
  return gear
}

export function gearMaterial(slot: GearSlot, piece: number) {
  const { category } = wardrobe[slot]
  if (category === 'shoulders') return shoulderCatalog[piece - 1]?.material
  if (category === 'head') return headwearCatalog[piece - 1]?.material
  return bodyGearVariant(category, piece)?.material ?? materials[piece - 1]
}
