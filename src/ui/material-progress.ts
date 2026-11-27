import type { AchievementData } from '../game/achievements/journal'

export interface BlockCollection {
  readonly seen: ReadonlySet<number>
  readonly mined: ReadonlySet<number>
}
export interface CollectionProgress { seen: number; mined: number; total: number }

/** Index the block lists of a journal for quick lookups while rendering the catalog. */
export function blockCollection({ blocksSeen, blocksMined }: Pick<AchievementData, 'blocksSeen' | 'blocksMined'>): BlockCollection {
  return { seen: new Set(blocksSeen), mined: new Set(blocksMined) }
}

/** Count how many of the given kinds were seen and mined. */
export function collectionProgress(ids: readonly number[], { seen, mined }: BlockCollection): CollectionProgress {
  return { seen: ids.filter(id => seen.has(id)).length, mined: ids.filter(id => mined.has(id)).length, total: ids.length }
}

export const collectionLabel = ({ seen, mined, total }: CollectionProgress) =>
  `${seen} / ${total} gesehen · ${mined} / ${total} abgebaut`
