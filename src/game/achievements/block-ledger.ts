import { isBlockKind, kindGroup } from './block-kinds'

/** Read a stored kind list as unique, ascending and still existing block kinds. */
export function readKinds(raw: unknown): number[] {
  if (!Array.isArray(raw)) return []
  const kinds = raw.filter((value): value is number => typeof value === 'number' && isBlockKind(value))
  return [...new Set(kinds)].sort((a, b) => a - b)
}

/** Lowest index at which a kind keeps an ascending list sorted. */
function insertionIndex(list: readonly number[], kind: number) {
  let low = 0, high = list.length
  while (low < high) {
    const middle = (low + high) >>> 1
    if (list[middle] < kind) low = middle + 1
    else high = middle
  }
  return low
}

/** Keeps a sorted list of block kinds in place and counts them per material catalog section. */
export class BlockLedger {
  private readonly kinds: Set<number>
  private readonly groups = new Map<string, number>()

  constructor(private readonly list: number[]) {
    this.kinds = new Set(list)
    for (const kind of list) this.tally(kind)
  }

  /** Record a kind and report whether it was new. */
  add(kind: number) {
    if (this.kinds.has(kind)) return false
    this.kinds.add(kind)
    this.list.splice(insertionIndex(this.list, kind), 0, kind)
    this.tally(kind)
    return true
  }

  /** Number of recorded kinds, optionally only those of one catalog section. */
  size(group?: string) {
    return group === undefined ? this.kinds.size : this.groups.get(group) ?? 0
  }

  private tally(kind: number) {
    const group = kindGroup(kind)
    if (group !== undefined) this.groups.set(group, (this.groups.get(group) ?? 0) + 1)
  }
}
