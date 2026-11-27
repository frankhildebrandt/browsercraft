/** Anything that keeps burning fuses, such as the explosives of one island. */
export interface FuseHolder { readonly primedCount: number }

/** Burning fuses the whole server allows at once, across all islands. */
export const SERVER_PRIMED_LIMIT = 256

/**
 * A cap on burning fuses shared by several holders. It counts the fuses the holders report instead of booking them,
 * so an island that is unloaded or replaced with fuses still burning cannot leak any of the budget.
 */
export class PrimedBudget {
  private readonly holders = new Set<WeakRef<FuseHolder>>()

  constructor(readonly limit: number) {}

  join(holder: FuseHolder) { this.holders.add(new WeakRef(holder)) }

  /** Burning fuses of every holder still alive. */
  get used(): number {
    let total = 0
    for (const reference of this.holders) {
      const holder = reference.deref()
      if (holder) total += holder.primedCount
      else this.holders.delete(reference)
    }
    return total
  }

  get full() { return this.used >= this.limit }
}

export const serverPrimedBudget = new PrimedBudget(SERVER_PRIMED_LIMIT)
