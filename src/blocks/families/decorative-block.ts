import { enclosingBox } from '../geometry'
import { woodIngredient, woodVariant } from '../../world/wood-species'
import type { Wood } from '../../world/wood-species'
import { isBoxParts, type BlockGeometry, type BoxParts } from '../block-geometry'
import { BlockType } from '../block-type'
import type { BlockRest, BlockUseLink, CraftStation } from '../block-type'
import type { LightEmission } from '../light'
import { blockAudioProfiles, type BlockAudio } from '../block-audio'

export const decorationCategories = {
  wood: 'Holz & Flechtwerk', masonry: 'Massivblöcke', stone: 'Stein & Relief', ceramic: 'Keramik & Fliesen', metal: 'Metall & Gitter',
  interior: 'Inneneinrichtung', garden: 'Garten & Wege', light: 'Laternen', shore: 'Küste & Riff',
  ornaments: 'Ornamente & Stuck', rural: 'Hof & Zeltlager',
} as const
export type DecorationCategory = keyof typeof decorationCategories
export type DecorationPattern = 'limewash' | 'sgraffitoBraid' | 'plasterStar' | 'brick' | 'ashlar' | 'tiles' | 'relief' | 'glaze' | 'rosette' | 'mosaic' |
  'metal' | 'pillar' | 'polished' | 'terrazzo' | 'roof' | 'parquet' | 'boards' | 'panel' | 'weave' |
  'rug' | 'seat' | 'planter' | 'soil' | 'mossStone' | 'lattice' | 'lantern' | 'moldWater' |
  'coral' | 'polyps' | 'shell' | 'rope' | 'fungus' | 'compass' | 'signal' |
  'fronds' | 'lanternweed' | 'starwort' | 'moonbell' | 'veil' | 'glowMoss' | 'books' | 'canvas' | 'hay' | 'millFurrows' | 'breadCrust' |
  'lacedHide' | 'paintedHem' | 'carvedEye' | 'paintedCedar' | 'paintedPanel' | 'barnBoards' | 'trailStones' |
  'sunCourse' | 'tideInlay' | 'stormRivets' | 'rimeveins' | 'rootBraid' | 'lens' | 'fjordKnot' | 'riftChisel' | 'sulfurVeins' | 'fossilFrond' |
  'rimePrism' | 'blackfrostPlate' | 'moonIvory' | 'amethystVault' | 'graveBrine' | 'mourningSilk' | 'skullStone' | 'boneCarving' | 'witchlight' | 'runicInlay' | 'limestoneRib' | 'springMosaic' | 'auroraWeave' | 'wovenSteppe' | 'saltCrystal' | 'brokenCrown' | 'courtSetts' | 'brambleBadge' | 'wardLight' | 'weatherDial' | 'mosaicDust' | 'waxLetter' | 'scrollCase'
  | 'barleyBroth' | 'beatenCopper' | 'seedDrawers' | 'seedEnvelope' | 'ashPoppies' | 'poppyHem' | 'hemSieve' | 'rayCopper' | 'buoyStripe' | 'quartzCourses' | 'forkMark' | 'archMark'
  | 'splitShingles'
  | 'dripstone'
  | 'hullRivets' | 'sheerLine' | 'deckSeams' | 'deckSeamsAcross' | 'linoleum' | 'honourClock' | 'steamerTrunk' | 'furnaceDoors' | 'furnaceFire' | 'cutGlass' | 'chain' | 'deckhead'

export interface DecorationOptions {
  category: DecorationCategory
  pattern: DecorationPattern
  top?: DecorationPattern
  shape?: BoxParts
  solid?: boolean
  /** `false` keeps the block in place without support, like the fixed bottom plating of a moored hull. */
  falls?: boolean
  occludes?: boolean
  fuel?: boolean
  aquatic?: boolean
  build?: boolean
  station?: CraftStation
  recipeStation?: CraftStation
  useReplacement?: number
  useLinks?: readonly BlockUseLink[]
  useTone?: number
  toneVoice?: BlockType['toneVoice']
  useBlockedNotice?: string
  inspection?: BlockType['inspection']
  rest?: BlockRest
  plantingSurface?: number
  rootsOnPlanter?: boolean
  light?: LightEmission
  harvestByHand?: boolean
  drop?: number
  output?: number
  ingredients?: ReadonlyArray<readonly [id: number, count: number]>
  audio?: BlockAudio
}

function decorationAudio(category: DecorationCategory, pattern: DecorationPattern) {
  if (pattern === 'mourningSilk' || pattern === 'rug' || pattern === 'canvas' || pattern === 'lacedHide' || pattern === 'paintedHem' || pattern === 'hay') return blockAudioProfiles.cloth
  if (category === 'metal' || pattern === 'metal' || pattern === 'stormRivets' || pattern === 'hullRivets') return blockAudioProfiles.metal
  if (category === 'wood') return blockAudioProfiles.wood
}

export class DecorativeBlock extends BlockType {
  readonly category: DecorationCategory
  readonly pattern: DecorationPattern
  readonly top?: DecorationPattern
  readonly fuel?: boolean
  readonly output: number
  readonly ingredients?: DecorationOptions['ingredients']
  readonly recipeStation: CraftStation
  readonly #options: DecorationOptions

  constructor(id: number, name: string, color: string, options: DecorationOptions) {
    const { category, pattern, top, shape, fuel, output = 1, ingredients } = options
    const geometry: BlockGeometry = shape === undefined
      ? { render: 'opaque' }
      : { render: 'furniture', box: isBoxParts(shape) ? enclosingBox(shape) : undefined, parts: shape }
    super(id, name, color, options.harvestByHand ? .24 : fuel ? .46 : 1, {
      ...geometry, solid: options.solid, falls: options.falls, drop: options.drop, occludes: options.occludes ?? (!shape && pattern !== 'lattice' && pattern !== 'chain'),
      tier: fuel || options.harvestByHand ? 0 : 1, preferredTool: fuel ? 'axe' : undefined,
      burnTicks: fuel ? 20 : undefined, light: options.light, aquatic: options.aquatic,
      build: options.build, use: options.station, useReplacement: options.useReplacement, useLinks: options.useLinks,
      useTone: options.useTone, toneVoice: options.toneVoice, useBlockedNotice: options.useBlockedNotice, inspection: options.inspection, rest: options.rest,
      plantingSurface: options.plantingSurface, rootsOnPlanter: options.rootsOnPlanter,
      audio: options.audio ?? decorationAudio(category, pattern),
    })
    this.category = category
    this.pattern = pattern
    this.top = top
    this.fuel = fuel
    this.output = output
    this.ingredients = ingredients
    this.recipeStation = options.recipeStation ?? 'bench'
    this.#options = { ...options }
  }

  forWood(wood: Wood): DecorativeBlock {
    return new DecorativeBlock(woodVariant(this.id, wood), `${this.name} (${wood.name})`, wood.color, {
      ...this.#options, ingredients: this.ingredients?.map(([id, count]) => [woodIngredient(id, wood), count]),
    })
  }

  static parquet(wood: Wood) {
    return new DecorativeBlock(wood.parquet, wood.prefix + 'parkett', wood.color, {
      category: 'wood', pattern: 'boards', top: 'parquet', fuel: true, output: 4, ingredients: [[wood.boards, 3]],
    })
  }
}
