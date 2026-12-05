/** A mob only turns to another attacker once that one leads its current target by this factor. */
const SWITCH_LEAD = 1.1

/**
 * Who a mob is angry at and how much. Damage and healing raise threat; the mob attacks whoever leads the table, and
 * a taunt forces its attention for a few seconds.
 */
export class ThreatTable {
  private readonly entries = new Map<string, number>()
  private forced?: { readonly id: string; readonly until: number }

  get size() { return this.entries.size }
  get ids() { return [...this.entries.keys()] }
  has(id: string) { return this.entries.has(id) }
  of(id: string) { return this.entries.get(id) ?? 0 }

  add(id: string, amount: number) {
    this.entries.set(id, this.of(id) + Math.max(0, amount))
  }

  drop(id: string) {
    this.entries.delete(id)
    if (this.forced?.id === id) this.forced = undefined
  }

  clear() {
    this.entries.clear()
    this.forced = undefined
  }

  /** Put `id` at the top of the table and hold the mob's attention on it until `until`. */
  taunt(id: string, until: number) {
    this.entries.set(id, Math.max(this.of(id), ...this.entries.values()) + 1)
    this.forced = { id, until }
  }

  /**
   * The fighter to attack at time `now`: the taunting one, else the leader of the table. The `current` target is
   * kept until somebody else clearly leads, so two close attackers do not make the mob spin.
   */
  target(current: string | undefined, now: number): string | undefined {
    if (this.forced && now < this.forced.until && this.entries.has(this.forced.id)) return this.forced.id
    let leader: string | undefined, most = -1
    for (const [id, threat] of this.entries) {
      if (threat > most) [leader, most] = [id, threat]
    }
    if (current !== undefined && this.entries.has(current) && most < this.of(current) * SWITCH_LEAD) return current
    return leader
  }
}
