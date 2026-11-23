import type { TerrainBlock } from '../../families/terrain-block'
import { sortDefinitions } from '../../sort-definitions'

export const terrainBlocks = sortDefinitions(Object.values(import.meta.glob<TerrainBlock>([
  './**/*.ts', '!./**/catalog.ts',
], { eager: true, import: 'default' })))
