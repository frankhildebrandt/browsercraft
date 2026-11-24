import type { IslandBiome } from '../world/biomes'
import type { Appearance } from './appearance'
import { folk } from './catalog'
import type { FolkId } from './catalog'
import { bodyGearPiece } from './body-gear-catalog'
import { headwearPiece } from './headwear-catalog'
import { folkLoadouts } from './folk-loadouts'
import { equipWardrobe, presetGear } from './outfits'
import type { GearPreset } from './outfits'
import { gearFields, gearMaterial, gearSlots } from './wardrobe'

export interface FolkArmor extends GearPreset {
  name: string
  biomes: readonly [IslandBiome, ...IslandBiome[]]
  design: string
}

const lamellarCap = headwearPiece('lamellar')
const spangenHelm = headwearPiece('spangen')
const visorHelm = headwearPiece('visor')
const crestHelm = headwearPiece('crest')

export const folkArmory = {
  human: {
    name: 'Wegwacht', biomes: ['hafermark', 'birkenhain'], design: 'Eiserner Wappenschild mit gerader Schulterspange',
    colors: [3, 24, 9], pattern: 6, pieces: [visorHelm, 4, 4, 2, bodyGearPiece('hands', 'sealGlove'),
      bodyGearPiece('waist', 'shieldBelt'), 4, 2, 4],
  },
  tusk: {
    name: 'Aschezahn', biomes: ['rotbruch', 'aschelande'], design: 'Schwere Kieferplatten und eine hohe Zackenschulter',
    colors: [4, 12, 10], pattern: 4, pieces: [crestHelm, 4, bodyGearPiece('chest', 'bastionCuirass'), 4, bodyGearPiece('hands', 'clawGlove'),
      3, 4, bodyGearPiece('feet', 'jointBoot'), 3],
  },
  gnome: {
    name: 'Nietenwerk', biomes: ['kupferarkaden', 'kupfercanyon'], design: 'Runde Kupferplatten mit Nietenkränzen und Zahnkanten',
    colors: [8, 23, 0], pattern: 3, pieces: [spangenHelm, 3, 4, bodyGearPiece('wrists', 'splitBracer'), bodyGearPiece('hands', 'fistGlove'),
      4, 3, 2, bodyGearPiece('back', 'backShield')],
  },
  dwarf: {
    name: 'Reifgratschmiede', biomes: ['reifgrat', 'nordwerk'], design: 'Breite Eisenriegel mit flachen Schulterschilden und Fellstulpen',
    colors: [3, 18, 20], pattern: 1, pieces: [spangenHelm, 4, 4, 5, 5,
      4, bodyGearPiece('legs', 'blockKnee'), bodyGearPiece('feet', 'blockBoot'), 5],
  },
  elf: {
    name: 'Blattwacht', biomes: ['wurzelwildnis', 'nebelterrassen'], design: 'Schlanke Blattplatten mit erhabenen Adern und aufschwingenden Schultern',
    colors: [25, 27, 9], pattern: 5, pieces: [lamellarCap, 3, bodyGearPiece('chest', 'scaleCuirass'), 2, bodyGearPiece('hands', 'gripGlove'),
      3, 3, bodyGearPiece('feet', 'spurBoot'), 1],
  },
  ox: {
    name: 'Weidenhorn', biomes: ['donnerweiden', 'hafermark'], design: 'Runder Brustschild, gebogene Schulterbügel und offener Kopfschmuck',
    colors: [7, 28, 0], pattern: 6, pieces: [spangenHelm, 4, 4, bodyGearPiece('wrists', 'roundBracer'), 2,
      bodyGearPiece('waist', 'shieldBelt'), 3, 0, bodyGearPiece('back', 'bannerFrame')],
  },
  bone: {
    name: 'Rippenwacht', biomes: ['nebelkrone', 'kronenfall'], design: 'Freiliegende Rippenbögen über dunklem Grund und knöcherne Schultern',
    colors: [22, 4, 0], pattern: 3, pieces: [visorHelm, 3, bodyGearPiece('chest', 'ribCuirass'), 3, bodyGearPiece('hands', 'clawGlove'),
      3, bodyGearPiece('legs', 'ridgeKnee'), 3, 1],
  },
  star: {
    name: 'Sternprisma', biomes: ['kristallhochland', 'sonnengeoden'], design: 'Facettierte Brustplatte mit Prismenbesatz und hohen Kristallschultern',
    colors: [18, 16, 21], pattern: 3, pieces: [crestHelm, 4, 4, bodyGearPiece('wrists', 'edgeBracer'), bodyGearPiece('hands', 'sealGlove'),
      4, 4, bodyGearPiece('feet', 'ridgeBoot'), 4],
  },
  troll: {
    name: 'Schilfhauer', biomes: ['leuchtmoor', 'mangroven'], design: 'Versetzte Reetplatten und ein hoch gebundener Schilffächer',
    colors: [24, 26, 29], pattern: 5, pieces: [lamellarCap, 3, 3, 6, 0,
      bodyGearPiece('waist', 'braidBelt'), 3, 2, bodyGearPiece('back', 'wovenPack')],
  },
  kobold: {
    name: 'Stollenlicht', biomes: ['gipsduenen', 'kreidebruch'], design: 'Kurze Schlagplatten mit Gitterrahmen und prismatischer Helmlaterne',
    colors: [6, 5, 10], pattern: 2, pieces: [3, 3, 3, 2, bodyGearPiece('hands', 'gripGlove'),
      bodyGearPiece('waist', 'pouchBelt'), 2, 2, 2],
  },
  satyr: {
    name: 'Dornbastion', biomes: ['daemmerhain', 'wurzelwildnis'], design: 'Aufeinanderliegende Rindenschilde, Dornschultern und freie Hufe',
    colors: [6, 25, 7], pattern: 6, pieces: [3, 4, 3, bodyGearPiece('wrists', 'scaleCuff'), bodyGearPiece('hands', 'clawGlove'),
      3, bodyGearPiece('legs', 'scaleLeg'), 0, 1],
  },
  reef: {
    name: 'Riffschale', biomes: ['flutgarten', 'perlenlagune'], design: 'Gewölbter Muschelpanzer mit Perle und seitlichen Flossenschultern',
    colors: [22, 23, 21], pattern: 4, pieces: [spangenHelm, 3, bodyGearPiece('chest', 'shellCuirass'), bodyGearPiece('wrists', 'scaleCuff'), 0,
      3, 3, bodyGearPiece('feet', 'strapSandal'), bodyGearPiece('back', 'scaleCape')],
  },
  scale: {
    name: 'Glutkamm', biomes: ['vulkan', 'basaltwueste'], design: 'Spitze Lavaschuppen in Reihen und ein aufragender Kamm',
    colors: [12, 4, 10], pattern: 4, pieces: [lamellarCap, 4, bodyGearPiece('chest', 'scaleCuirass'), 4, bodyGearPiece('hands', 'scaleGlove'),
      3, 3, bodyGearPiece('feet', 'scaleBoot'), 3],
  },
  spore: {
    name: 'Sporenschild', biomes: ['sporendelta', 'mondseen'], design: 'Gewölbte Schirmplatten mit erhabenen Lamellen und breitem Kragen',
    colors: [14, 16, 30], pattern: 7, pieces: [spangenHelm, 3, bodyGearPiece('chest', 'shellCuirass'), bodyGearPiece('wrists', 'roundBracer'), 2,
      3, 3, 2, bodyGearPiece('back', 'scaleCape')],
  },
  stone: {
    name: 'Schichtenpanzer', biomes: ['koenigsgipfel', 'marmorkarst'], design: 'Versetzte Steinplatten mit gestufter Schulter und tiefen Fugen',
    colors: [2, 3, 5], pattern: 0, pieces: [visorHelm, 4, bodyGearPiece('chest', 'bastionCuirass'), 4, 3,
      4, bodyGearPiece('legs', 'sideLeg'), bodyGearPiece('feet', 'blockBoot'), 4],
  },
  lynx: {
    name: 'Nachtpfote', biomes: ['nebelwald', 'daemmerhain'], design: 'Schmaler Zapfenpanzer mit einer sichelförmigen Schulter',
    colors: [18, 17, 20], pattern: 3, pieces: [lamellarCap, 3, 3, 3, bodyGearPiece('hands', 'gripGlove'),
      3, bodyGearPiece('legs', 'trailPad'), 2, bodyGearPiece('back', 'shortCape')],
  },
} as const satisfies Record<FolkId, FolkArmor>

export const folkTiers = { casual: 'Alltag', light: 'Leicht', lamellar: 'Lamellen', heavy: 'Schwer' } as const
export type FolkTier = keyof typeof folkTiers
export const folkTierIds = Object.keys(folkTiers) as FolkTier[]

function homeKits(id: FolkId): Record<FolkTier, FolkArmor> {
  const signature = folkArmory[id]
  const [casual, light, counter] = folkLoadouts[id].map(({ home, ...set }): FolkArmor =>
    ({ ...set, biomes: [signature.biomes[home]] }))
  const heavy = gearMaterial('chest', signature.pieces[2]) === 'Platte'
  return { casual, light, lamellar: heavy ? counter : signature, heavy: heavy ? signature : counter }
}

const byFolk = Object.fromEntries(folk.map(({ anatomy }) => [anatomy, homeKits(anatomy)])) as Record<FolkId, Record<FolkTier, FolkArmor>>

export function folkKitsFor(appearance: Appearance) {
  return byFolk[folk[appearance.features.folk].anatomy]
}

export function equippedFolkTier(appearance: Appearance): FolkTier {
  const kits = folkKitsFor(appearance)
  const selected = folkTierIds.find(tier => {
    const expected = presetGear(kits[tier])
    return gearSlots.every(slot => gearFields.every(field => expected[slot][field] === appearance.gear[slot][field]))
  })
  return selected ?? (gearMaterial('chest', folkArmorFor(appearance).pieces[2]) === 'Platte' ? 'heavy' : 'lamellar')
}

export function folkArmorFor(appearance: Appearance): FolkArmor {
  return folkArmory[folk[appearance.features.folk].anatomy]
}

/** Equip the current folk's home kit without changing the character's features. */
export function equipFolkArmor(appearance: Appearance, tier?: FolkTier) {
  equipWardrobe(appearance, tier ? folkKitsFor(appearance)[tier] : folkArmorFor(appearance))
}
