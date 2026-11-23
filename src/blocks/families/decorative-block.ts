import type { Box } from '../../world/construction'
import { woodIngredient, woodVariant } from '../../world/wood-species'
import type { Wood } from '../../world/wood-species'
import { BlockType } from '../block-type'

export const decorationCategories = {
  wood: 'Holz & Flechtwerk', stone: 'Stein & Relief', ceramic: 'Keramik & Fliesen', metal: 'Metall & Gitter',
  interior: 'Inneneinrichtung', garden: 'Garten & Wege', light: 'Laternen',
} as const
export type DecorationCategory = keyof typeof decorationCategories
export type DecorationPattern = 'brick' | 'ashlar' | 'tiles' | 'relief' | 'glaze' | 'rosette' | 'mosaic' |
  'metal' | 'pillar' | 'polished' | 'terrazzo' | 'roof' | 'parquet' | 'boards' | 'panel' | 'weave' |
  'rug' | 'seat' | 'planter' | 'soil' | 'mossStone' | 'lattice' | 'lantern'

const shapes = {
  carpet: [[0, 0, 0], [1, .036, 1]],
  column: [[.20, 0, .20], [.80, 1, .80]],
  seat: [[.09, 0, .09], [.91, .56, .91]],
  planter: [[.10, 0, .10], [.90, .60, .90]],
  border: [[0, 0, .09], [1, .33, .91]],
  lantern: [[.22, 0, .22], [.78, .77, .78]],
} satisfies Record<string, Box>

interface DecorationOptions {
  category: DecorationCategory
  pattern: DecorationPattern
  top?: DecorationPattern
  shape?: keyof typeof shapes
  fuel?: boolean
  output: number
  ingredients: ReadonlyArray<readonly [id: number, count: number]>
}

export class DecorativeBlock extends BlockType {
  readonly category: DecorationCategory
  readonly pattern: DecorationPattern
  readonly top?: DecorationPattern
  readonly shape?: keyof typeof shapes
  readonly fuel?: boolean
  readonly output: number
  readonly ingredients: DecorationOptions['ingredients']

  constructor(id: number, name: string, color: string, options: DecorationOptions) {
    const { category, pattern, top, shape, fuel, output, ingredients } = options
    super(id, name, color, fuel ? .46 : 1, {
      render: shape ? 'furniture' : 'opaque', solid: shape !== 'carpet', occludes: !shape && pattern !== 'lattice',
      tier: fuel ? 0 : 1, preferredTool: fuel ? 'axe' : undefined, burnTicks: fuel ? 20 : undefined, glows: category === 'light',
    })
    this.category = category
    this.pattern = pattern
    this.top = top
    this.shape = shape
    this.fuel = fuel
    this.output = output
    this.ingredients = ingredients
  }

  get box(): Box | undefined { return this.shape ? shapes[this.shape] : undefined }

  forWood(wood: Wood): DecorativeBlock {
    return new DecorativeBlock(woodVariant(this.id, wood), `${this.name} (${wood.name})`, wood.color, {
      ...this, ingredients: this.ingredients.map(([id, count]) => [woodIngredient(id, wood), count]),
    })
  }

  static parquet(wood: Wood) {
    return new DecorativeBlock(wood.parquet, wood.prefix + 'parkett', wood.color, {
      category: 'wood', pattern: 'boards', top: 'parquet', fuel: true, output: 4, ingredients: [[wood.boards, 3]],
    })
  }
}
