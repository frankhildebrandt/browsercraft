const NOTICE_INTERVAL = 2000

/** German notice text for one or several newly seen block names. */
export function discoveryText([first, ...others]: readonly string[]) {
  return others.length ? `Neu entdeckt: ${first} und ${others.length} weitere` : `Neu entdeckt: ${first}`
}

/** Announces newly seen block kinds at most every two seconds and never the backlog of an arrival. */
export class BlockDiscoveryNotice {
  private known?: Set<number>
  private pending: number[] = []
  private shownAt = -Infinity

  constructor(private readonly show: (message: string) => void, private readonly name: (kind: number) => string) {}

  /** Take the journal of an arrival as already known; without one, the next update becomes the baseline. */
  reset(seen?: readonly number[]) {
    this.known = seen && new Set(seen)
    this.pending = []
  }

  /** Gather kinds the journal did not hold before and announce them once the interval has passed. */
  update(seen: readonly number[], now: number) {
    if (!this.known) {
      this.known = new Set(seen)
      return
    }
    for (const kind of seen) if (!this.known.has(kind)) {
      this.known.add(kind)
      this.pending.push(kind)
    }
    if (!this.pending.length || now - this.shownAt < NOTICE_INTERVAL) return
    this.shownAt = now
    this.show(discoveryText(this.pending.map(this.name)))
    this.pending = []
  }
}
