import type { BlockType } from './block-type'

/** Use stable block IDs to break ties regardless of file order in the build. */
export function sortDefinitions<T extends BlockType>(definitions: T[], order?: (block: T) => number): readonly T[] {
  return definitions.sort((a, b) => (order ? order(a) - order(b) : 0) || a.id - b.id)
}
