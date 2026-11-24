import { BlockType } from '../block-type'
import type { BlockOptions } from '../block-type'
import { blockAudioProfiles } from '../block-audio'

type RGB = readonly [number, number, number]
type Pattern = 'grain' | 'bands' | 'clods' | 'leaves' | 'needles' | 'reeds' | 'cactus' |
  'brick' | 'ice' | 'embers' | 'coral' | 'bamboo' | 'snow-cap'
export type TerrainPalette = { dark: RGB; light: RGB } &
  ({ pattern: Pattern } | { pattern: 'cracks'; roughness?: number })

export class TerrainBlock extends BlockType {
  constructor(id: number, name: string, color: string, hardness: number,
    readonly palette: TerrainPalette, options: BlockOptions = {}, readonly faceCover?: { top: number; bottom: number }) {
    super(id, name, color, hardness, {
      audio: faceCover?.top ?? (palette.pattern === 'ice' ? blockAudioProfiles.ice : undefined), ...options,
    })
  }
}
