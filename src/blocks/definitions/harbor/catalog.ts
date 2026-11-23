import type { DockBlock } from '../../families/dock-block'
import { sortDefinitions } from '../../sort-definitions'

export const dockBlocks = sortDefinitions(Object.values(import.meta.glob<DockBlock>([
  './**/*.ts', '!./**/catalog.ts',
], { eager: true, import: 'default' })))
