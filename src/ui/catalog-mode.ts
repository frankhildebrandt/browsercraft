import { toolCatalog } from '../items/catalog'
import { materialGroups } from '../world/material-groups'
import type { BlockCollection } from './material-progress'

export interface CatalogSection { readonly key: string; readonly name: string; readonly ids: readonly number[]; readonly blocks: boolean }
export type InventoryPage = 'chest' | 'materials' | 'blocks' | 'supplies'

const blockSections: readonly CatalogSection[] = materialGroups.map(group => ({ ...group, blocks: true }))
const editableSections: readonly CatalogSection[] = [...blockSections, { key: 'tools', name: 'Werkzeuge', ids: toolCatalog, blocks: false }]

/** The catalog sections to show: the read-only block book leaves out tools because they are no blocks. */
export const catalogSections = (readOnly: boolean) => readOnly ? blockSections : editableSections

/** The click action of a catalog tile; a read-only catalog offers none. */
export function catalogOffer(id: number, assign?: (id: number) => void): (() => void) | undefined {
  return assign && (() => assign(id))
}

/** Decide which inventory page to show; only free building may take materials, collect mode reads the block book. */
export function inventoryPage({ chest, creative, blockBook }: { chest: boolean; creative: boolean; blockBook: boolean }): InventoryPage {
  if (chest) return 'chest'
  if (creative) return 'materials'
  return blockBook ? 'blocks' : 'supplies'
}

/** Tell whether the marks of a catalog would change between two collections; the lists only ever grow. */
export function collectionChanged(before?: BlockCollection, after?: BlockCollection) {
  if (!before || !after) return before !== after
  return before.seen.size !== after.seen.size || before.mined.size !== after.mined.size
}
