/** three.js compiles one shader variant per point-light count; counts are kept in steps of this size. */
export const LIGHT_SLOT_STEP = 4

/** Round a light count up to the slot count the scene shows for it. */
export const lightSlots = (count: number) => Math.ceil(count / LIGHT_SLOT_STEP) * LIGHT_SLOT_STEP

/**
 * Compile the point-light counts the scene may switch between in the background, one at a time, so walking toward a
 * new lamp never stalls a frame on a synchronous shader compile. Any new program from elsewhere (a changed setting,
 * a material seen for the first time) restarts the warm-up, because its other light counts are not compiled yet.
 */
export class LightVariants {
  private ready = new Set<number>()
  private pending: number[] = []
  private busy = false
  private generation = 0
  private programs = -1
  private quiet = 0
  /** While loading, before the first warm-up, any count may compile synchronously like before. */
  private eager = true

  /** `settleTicks` frames without new programs must pass before warming starts, so loading does not restart it. */
  constructor(private readonly warm: (slots: number) => Promise<unknown>, private readonly changed: () => void,
    private readonly settleTicks = 60) {}

  /** Advance the warm-up; `shown` is the slot count on screen, `budget` the most lights, `programs` the program total. */
  tick(shown: number, budget: number, programs: () => number) {
    if (programs() !== this.programs) this.restart(shown, budget)
    this.programs = programs()
    if (this.quiet++ < this.settleTicks || this.busy || !this.pending.length) return
    const slots = this.pending.shift()!
    const generation = this.generation
    this.eager = false
    this.busy = true
    const done = this.warm(slots)
    this.programs = programs()
    void done.catch(() => {}).then(() => {
      if (generation !== this.generation) return
      this.busy = false
      this.ready.add(slots)
      this.changed()
    })
  }

  /**
   * Slot count to show for `wanted`: itself once compiled or while still loading, else the closest compiled count
   * above, else the largest below.
   */
  choose(wanted: number) {
    if (this.eager || this.ready.has(wanted)) return wanted
    const compiled = [...this.ready].sort((a, b) => a - b)
    return compiled.find(slots => slots > wanted) ?? compiled.at(-1) ?? wanted
  }

  private restart(shown: number, budget: number) {
    this.quiet = 0
    this.generation++
    this.busy = false
    this.ready = new Set([shown])
    this.pending = []
    for (let slots = 0; slots <= lightSlots(budget); slots += LIGHT_SLOT_STEP) if (slots !== shown) this.pending.push(slots)
    this.pending.sort((a, b) => Math.abs(a - shown) - Math.abs(b - shown) || a - b)
  }
}
