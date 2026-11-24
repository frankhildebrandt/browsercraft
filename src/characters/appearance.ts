import { baseClothingOptions } from './base-clothing'
import type { BaseClothing } from './base-clothing'
import { dyes, features, folk, legacyFeatureKeys } from './catalog'
import type { Feature } from './catalog'
import { expressions } from './expressions'
import { emptyGear, expandGearPairs, gearFields, gearSlots, patterns, wardrobe, ww1Slots, ww2Slots } from './wardrobe'
import type { Gear, GearSlot } from './wardrobe'

export const AVATARS = [
  { id: 'runa', name: 'Runa' }, { id: 'taro', name: 'Taro' }, { id: 'mira', name: 'Mira' },
] as const
export type ClassicAvatar = typeof AVATARS[number]['id']
export type CustomAvatar = `ww${1 | 2 | 3 | 4 | 5}-${string}`
export type Avatar = ClassicAvatar | CustomAvatar

export interface Appearance {
  features: Record<Feature, number>
  gear: Record<GearSlot, Gear>
  baseClothing: BaseClothing
}

export const featureKeys = Object.keys(features) as Feature[]
const prefixLength = 4
const clothingBytes = 2
const browBytes = 1
const digitFormat = /^ww[1-5]-[0-9a-f]+$/u
const codeLength = (slots: readonly GearSlot[], extraBytes = 0) =>
  prefixLength + (legacyFeatureKeys.length + slots.length * gearFields.length + extraBytes) * 2
export const characterCodeLength = codeLength(gearSlots, clothingBytes + browBytes)
export const dyeCombinations = BigInt(dyes.length) ** BigInt(gearSlots.length * 3)

function loadout(piece: number, primary: number, secondary: number, trim: number) {
  return Object.fromEntries(gearSlots.map(slot => [slot, { ...emptyGear(), piece, primary, secondary, trim }])) as Appearance['gear']
}

/** Make an editable starting character from a classic preset. */
export function defaultAppearance(avatar: ClassicAvatar = 'runa'): Appearance {
  const base: Appearance['features'] = {
    folk: 0, presentation: 1, body: 2, height: 2, head: 0, hair: 4, beard: 0, eyes: 0, nose: 1, mouth: 0,
    markings: 1, traits: 1, skin: 2, hairColor: 2, beardColor: 2, iris: 3, paint: 11, brows: 0,
  }
  const gear = avatar === 'taro' ? loadout(2, 7, 23, 9) :
    avatar === 'mira' ? loadout(1, 26, 30, 0) : loadout(2, 24, 22, 8)
  for (const slot of ['head', 'leftShoulder', 'rightShoulder', 'leftHand', 'rightHand'] as const) gear[slot] = emptyGear()
  if (avatar === 'taro') Object.assign(base, { presentation: 0, hair: 3, iris: 1, eyes: 3, mouth: 4 })
  if (avatar === 'mira') Object.assign(base, { hair: 5, skin: 1, beardColor: 4, hairColor: 4, mouth: 1 })
  return { features: base, gear, baseClothing: { shirt: 0, trousers: 0 } }
}

export function isClassicAvatar(value: unknown): value is ClassicAvatar {
  return AVATARS.some(avatar => avatar.id === value)
}

/** Encode visible equipment and use the earliest code version that represents the selected options. */
export function encodeAppearance(appearance: Appearance): CustomAvatar {
  const bytes = legacyFeatureKeys.map(key => appearance.features[key])
  for (const slot of gearSlots) {
    const gear = appearance.gear[slot]
    bytes.push(...gearFields.map(key => gear.piece ? gear[key] : 0))
  }
  const { shirt, trousers } = appearance.baseClothing
  const { brows } = appearance.features
  const prefix = brows ? 'ww5-' : shirt || trousers ? 'ww4-' : 'ww3-'
  if (prefix !== 'ww3-') bytes.push(shirt, trousers)
  if (brows) bytes.push(brows)
  return `${prefix}${bytes.map(value => value.toString(16).padStart(2, '0')).join('')}`
}

function limitsFor(slot: GearSlot, version: number) {
  const { category, pieces: options } = wardrobe[slot]
  let pieces = options.length
  if (version < 3 && category !== 'head' && category !== 'shoulders') pieces = 6
  if (version === 1) pieces = category === 'shoulders' ? 12 : 6
  return [pieces + 1, patterns.length, dyes.length, dyes.length, dyes.length]
}

export function decodeAppearance(value: unknown): Appearance | undefined {
  if (typeof value !== 'string') return
  const version = Number(value[2])
  const slots = version === 1 ? ww1Slots : version === 2 ? ww2Slots : gearSlots
  const extraBytes = version === 5 ? clothingBytes + browBytes : version === 4 ? clothingBytes : 0
  if (value.length !== codeLength(slots, extraBytes) || !digitFormat.test(value)) return
  const read = (index: number) => Number.parseInt(value.slice(prefixLength + index * 2, prefixLength + index * 2 + 2), 16)
  const entries = legacyFeatureKeys.map((key, index) => [key, read(index)] as const)
  if (entries.some(([key, option]) => option >= features[key].length)) return
  const gear = {} as Appearance['gear']
  for (const [index, slot] of slots.entries()) {
    const offset = legacyFeatureKeys.length + index * gearFields.length
    const values = gearFields.map((_, field) => read(offset + field))
    const limits = limitsFor(slot, version)
    if (values.some((option, field) => option >= limits[field]) || (!values[0] && values.some(Boolean))) return
    const [piece, pattern, primary, secondary, trim] = values
    gear[slot] = { piece, pattern, primary, secondary, trim }
  }
  if (version < 3) expandGearPairs(gear)
  const clothingOffset = legacyFeatureKeys.length + slots.length * gearFields.length
  const shirt = version >= 4 ? read(clothingOffset) : 0
  const trousers = version >= 4 ? read(clothingOffset + 1) : 0
  if (shirt >= baseClothingOptions.shirt.length || trousers >= baseClothingOptions.trousers.length) return
  const brows = version === 5 ? read(clothingOffset + clothingBytes) : 0
  if (brows >= features.brows.length) return
  const base = Object.fromEntries(entries) as Omit<Appearance['features'], 'brows'>
  return { features: { ...base, brows }, gear, baseClothing: { shirt, trousers } }
}

export function validAvatar(value: unknown): value is Avatar {
  return isClassicAvatar(value) || Boolean(decodeAppearance(value))
}

export function avatarName(avatar: Avatar) {
  const classic = AVATARS.find(option => option.id === avatar)
  const appearance = decodeAppearance(avatar)
  return classic?.name ?? (appearance ? folk[appearance.features.folk].name : 'Eigene Figur')
}

export function changeFolk(appearance: Appearance, index: number) {
  const origin = folk[index]
  Object.assign(appearance.features, { folk: index, skin: origin.skin, hairColor: origin.hair, beardColor: origin.hair })
}

const pick = (count: number, random: () => number) => Math.floor(random() * count)

/** Produce a reusable outfit and character independently of any player or NPC state. */
export function randomAppearance(random: () => number = Math.random): Appearance {
  const appearance = defaultAppearance()
  for (const field of legacyFeatureKeys) appearance.features[field] = pick(features[field].length, random)
  const { folk: index, skin, hairColor, beardColor } = appearance.features
  changeFolk(appearance, index)
  const { eyes, mouth } = expressions[pick(expressions.length, random)]
  Object.assign(appearance.features, { eyes, mouth })
  if (random() < .24) Object.assign(appearance.features, { skin, hairColor, beardColor })
  const palette = [pick(dyes.length, random), pick(dyes.length, random), pick(dyes.length, random)]
  const outfitDye = (channel: number) => random() < .76 ? palette[channel] : pick(dyes.length, random)
  for (const slot of gearSlots) {
    const piece = pick(wardrobe[slot].pieces.length + 1, random)
    appearance.gear[slot] = piece ? {
      piece, pattern: pick(patterns.length, random), primary: outfitDye(0), secondary: outfitDye(1), trim: outfitDye(2),
    } : emptyGear()
  }
  appearance.baseClothing = { shirt: outfitDye(1) + 1, trousers: outfitDye(0) + 1 }
  appearance.features.brows = pick(features.brows.length, random)
  return appearance
}
