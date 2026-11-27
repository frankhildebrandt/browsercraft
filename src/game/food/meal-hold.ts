import { MEAL_SECONDS } from './meal'

const FIRST_MUNCH = .12
const MUNCH_SECONDS = .28

export type MealCue = 'munch' | 'sated'

/**
 * The local side of holding the eat action: it drives the hand animation, the munch sounds and the sated hint, while
 * the server alone decides when an item is eaten.
 */
export class MealHold {
  eating = false
  private elapsed = 0
  private pressed = false
  private nextMunch = FIRST_MUNCH

  /** Progress of the current bite from 0 to 1, starting over for each further item while the action stays held. */
  get progress() { return this.eating ? this.elapsed % MEAL_SECONDS / MEAL_SECONDS : 0 }

  /** Advance one frame of holding (`held`) the eat action with `edible` food selected; returns a cue to present. */
  step(dt: number, held: boolean, edible: boolean, sated: boolean): MealCue | undefined {
    if (!held || !edible) return this.stop()
    const press = !this.pressed
    this.pressed = true
    if (sated) return this.refuse(press)
    this.eating = true
    this.elapsed += dt
    if (this.elapsed < this.nextMunch) return
    this.nextMunch += MUNCH_SECONDS
    return 'munch'
  }

  stop(): undefined {
    this.eating = this.pressed = false
    this.elapsed = 0
    this.nextMunch = FIRST_MUNCH
  }

  private refuse(press: boolean): MealCue | undefined {
    this.eating = false
    this.elapsed = 0
    this.nextMunch = FIRST_MUNCH
    return press ? 'sated' : undefined
  }
}
