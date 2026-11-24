import type { IslandBiome } from '../world/biomes'
import type { Appearance } from './appearance'
import { bodyGearPiece } from './body-gear-catalog'
import { headwearPiece } from './headwear-catalog'
import { emptyGear, expandGearPairs, ww1Slots } from './wardrobe'
import type { GearSlot } from './wardrobe'

export interface GearPreset {
  colors: readonly [primary: number, secondary: number, trim: number]
  pattern: number
  pieces: readonly [head: number, shoulders: number, chest: number, wrists: number, hands: number,
    waist: number, legs: number, feet: number, back: number]
}

interface Outfit extends GearPreset {
  name: string
  biomes: readonly IslandBiome[]
}

export const outfits = {
  trail: { name: 'Hafermark · Wanderzeug', biomes: ['temperate', 'hafermark', 'birkenhain', 'donnerweiden', 'windnadeln', 'mediterran'],
    colors: [26, 6, 0], pattern: 0, pieces: [2, 0, 2, 1, 0, 2, 2, 2, 2] },
  forest: { name: 'Wurzelwildnis · Waldläufer', biomes: ['nadelwald', 'herbstwald', 'mammutwald', 'zedernhochland', 'nebelwald',
    'wurzelwildnis', 'nebelterrassen', 'regenwald', 'ebenholzdschungel', 'smaragdtal'],
    colors: [24, 26, 7], pattern: 5, pieces: [headwearPiece('storm'), 2, 2, 2, 2, 2, 2, 2, 1] },
  winter: { name: 'Reifgrat · Winterfell', biomes: ['winterlande', 'alpen', 'frostfjord', 'reifgrat', 'koenigsgipfel', 'nordwerk', 'kristallhochland'],
    colors: [19, 21, 1], pattern: 2, pieces: [5, 5, 5, 5, 5, 2, 5, 5, 5] },
  desert: { name: 'Grauweite · Dünenläufer', biomes: ['wueste', 'steppe', 'savanne', 'salzpfanne', 'gipsduenen', 'kupfercanyon',
    'kreidebruch', 'tafelkrone', 'sonnengeoden', 'grauweite'],
    colors: [5, 12, 0], pattern: 3, pieces: [2, 1, 1, 1, 0, 1, 6, 2, 1] },
  coast: { name: 'Flutgärten · Riffweber', biomes: ['suedsee', 'flutgarten', 'perlenlagune', 'kelpkueste'],
    colors: [22, 11, 21], pattern: 1, pieces: [6, 6, 6, 6, 0, 6, 6, bodyGearPiece('feet', 'strapSandal'), bodyGearPiece('back', 'wovenPack')] },
  harbor: { name: 'Windklamm · Küstenwache', biomes: ['windklamm', 'sturmwerften', 'klippen', 'marmorkarst'],
    colors: [23, 20, 8], pattern: 1, pieces: [headwearPiece('storm'), 1, 2, 2, 2, 2, 2, 2, 1] },
  marsh: { name: 'Sporendelta · Moorweber', biomes: ['sumpf', 'schlamm', 'mangroven', 'leuchtmoor', 'sporendelta', 'mondseen', 'daemmerhain'],
    colors: [24, 16, 27], pattern: 7, pieces: [6, 6, 2, 6, 0, 6, 2, 2, 6] },
  forge: { name: 'Rotbruch · Basaltgarde', biomes: ['vulkan', 'basaltwueste', 'aschelande', 'rotbruch'],
    colors: [4, 12, 10], pattern: 4, pieces: [headwearPiece('crest'), 4, bodyGearPiece('chest', 'bastionCuirass'), 4, bodyGearPiece('hands', 'fistGlove'),
      3, 3, bodyGearPiece('feet', 'jointBoot'), 3] },
  city: { name: 'Kupferarkaden · Stadtwache', biomes: ['urban', 'kupferarkaden'],
    colors: [3, 23, 9], pattern: 6, pieces: [headwearPiece('spangen'), 3, 4, 3, 2, 4, 4, 2, 4] },
  dusk: { name: 'Nebelkrone · Grabhüter', biomes: ['nebelkrone', 'kronenfall'],
    colors: [14, 17, 1], pattern: 3, pieces: [headwearPiece('visor'), 3, 3, 3, 3, 3, 3, 3, 1] },
} as const satisfies Record<string, Outfit>

export type OutfitId = keyof typeof outfits
export const outfitIds = Object.keys(outfits) as OutfitId[]

export function outfitForBiome(biome: IslandBiome): OutfitId {
  return outfitIds.find(id => (outfits[id].biomes as readonly IslandBiome[]).includes(biome)) ?? 'trail'
}

export function equipOutfit(appearance: Appearance, id: OutfitId) {
  equipWardrobe(appearance, outfits[id])
}

export function presetGear({ pieces, pattern, colors: [primary, secondary, trim] }: GearPreset): Appearance['gear'] {
  const gear = {} as Appearance['gear']
  for (const [index, slot] of ww1Slots.entries()) {
    const piece = pieces[index]
    gear[slot] = piece ? { piece, pattern, primary, secondary, trim } : emptyGear()
  }
  return expandGearPairs(gear)
}

export function equipWardrobe(appearance: Appearance, preset: GearPreset) {
  appearance.gear = presetGear(preset)
}

/** Equip a new piece with the outfit's original dyes, or keep dyes on an already equipped slot. */
export function changePiece(appearance: Appearance, slot: GearSlot, piece: number, outfit: OutfitId) {
  const current = appearance.gear[slot]
  const { colors: [primary, secondary, trim], pattern } = outfits[outfit]
  appearance.gear[slot] = piece === 0 ? emptyGear() : current.piece ? { ...current, piece } : { piece, primary, secondary, trim, pattern }
}
