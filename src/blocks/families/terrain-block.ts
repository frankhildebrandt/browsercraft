import { BlockType } from '../block-type'
import type { BlockOptions } from '../block-type'

type RGB = readonly [number, number, number]
type Pattern = 'grain' | 'bands' | 'clods' | 'leaves' | 'needles' | 'reeds' | 'cactus' |
  'brick' | 'ice' | 'cracks' | 'embers' | 'coral' | 'bamboo'
export interface TerrainPalette { dark: RGB; light: RGB; pattern: Pattern }

export class TerrainBlock extends BlockType {
  constructor(id: number, name: string, color: string, hardness: number,
    readonly palette: TerrainPalette, options: BlockOptions = {}) {
    super(id, name, color, hardness, options)
  }
}
