import { HoldCycle } from 'slop3.js/input/hold'
import { MEAL_SECONDS } from './meal'

export type MealCue = 'munch' | 'sated'

/** Present a held meal locally while the server decides when an item is eaten. */
export class MealHold {
  private readonly hold = new HoldCycle(MEAL_SECONDS, .12, .28)

  get eating() { return this.hold.active }
  get progress() { return this.hold.progress }

  step(dt: number, held: boolean, edible: boolean, sated: boolean): MealCue | undefined {
    const cue = this.hold.step(dt, held && edible, sated)
    if (cue) return cue === 'blocked' ? 'sated' : 'munch'
  }

  stop() { return this.hold.stop() }
}
