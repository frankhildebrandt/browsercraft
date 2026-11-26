/** Seconds a point light takes to fade in or out when it joins or leaves the light budget. */
export const LIGHT_FADE_SECONDS = .4
/** A lit lamp ranks as if it were this share of its distance away, so nearly equal lamps do not swap. */
const LIT_DISTANCE_SHARE = .75

interface Slot<T> { source: T; weight: number; target: 0 | 1 }

/** Smooth start and end of a fade. */
const ease = (weight: number) => weight * weight * (3 - 2 * weight)

/** Squared-distance rank of a lamp for the budget: a lamp that already shines counts as closer. */
export function litRank<T extends { key: string }>(slots: LightSlots<T>, key: string, distanceSquared: number) {
  return slots.isLit(key) ? distanceSquared * LIT_DISTANCE_SHARE ** 2 : distanceSquared
}

/**
 * Keep each lit lamp in the same point-light slot and fade lamps in and out of the budget instead of switching them
 * between two frames. `weights` holds the eased weight per slot, for shaders that hand over to the light field.
 */
export class LightSlots<T extends { key: string }> {
  private slots: (Slot<T> | undefined)[] = []
  readonly weights: Float32Array<ArrayBuffer>

  constructor(capacity: number) {
    this.weights = new Float32Array(capacity)
  }

  /** Whether a lamp shines or fades in right now. */
  isLit(key: string) {
    return this.slots.some(slot => slot?.target === 1 && slot.source.key === key)
  }

  /** The lamp in a slot and its eased weight, or undefined for a dark slot. */
  at(index: number) {
    const slot = this.slots[index]
    return slot && { source: slot.source, weight: ease(slot.weight) }
  }

  /**
   * Light the `wanted` lamps in the first `count` slots. Lamps already lit keep their slot; new ones take a free slot
   * or the faintest fading one. With `snap`, every lamp jumps to its final weight, e.g. on the first layout.
   */
  assign(wanted: readonly T[], count: number, snap: boolean) {
    this.slots.length = Math.min(this.slots.length, count)
    const pending = new Map(wanted.map(source => [source.key, source]))
    for (const slot of this.slots) {
      if (!slot) continue
      const source = pending.get(slot.source.key)
      slot.target = source ? 1 : 0
      if (source) slot.source = source
      pending.delete(slot.source.key)
    }
    for (const source of pending.values()) {
      const index = this.freeSlot(count)
      if (index === undefined) break
      this.slots[index] = { source, weight: 0, target: 1 }
    }
    if (snap) this.fade(Infinity)
    else this.publish()
  }

  /** Advance every fade by `seconds` and free the slots that have faded out. */
  fade(seconds: number) {
    const step = seconds / LIGHT_FADE_SECONDS
    for (const [index, slot] of this.slots.entries()) {
      if (!slot) continue
      slot.weight = Math.min(1, Math.max(0, slot.weight + (slot.target ? step : -step)))
      if (!slot.target && !slot.weight) this.slots[index] = undefined
    }
    this.publish()
  }

  private freeSlot(count: number) {
    let faintest: number | undefined
    for (let index = 0; index < count; index++) {
      const slot = this.slots[index]
      if (!slot) return index
      if (!slot.target && (faintest === undefined || slot.weight < this.slots[faintest]!.weight)) faintest = index
    }
    return faintest
  }

  private publish() {
    this.weights.fill(0)
    for (const [index, slot] of this.slots.entries()) if (slot) this.weights[index] = ease(slot.weight)
  }
}
