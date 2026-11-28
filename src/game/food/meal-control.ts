import type { Session } from '../session'
import { HUNGER_NOTICE, SATED_NOTICE, eatsAt } from './meal'
import { MealHold } from './meal-hold'
import { hungerWarning } from './satiation'

interface MealFeedback {
  munch(swallow?: boolean): void
  notice(message: string): void
}

/** The player's side of eating: the local hold, its munch sounds and the hunger and sated hints. */
export class MealControl {
  private readonly hold = new MealHold()

  constructor(private readonly feedback: MealFeedback) {}

  /** Progress of the current bite for the hand animation, or undefined while not eating. */
  get bite() { return this.hold.eating ? this.hold.progress : undefined }

  get eating() { return this.hold.eating }

  /**
   * Advance the hold of the use action (`held`) at the aimed `target` block. Returns whether the use action eats
   * the selected food, in which case it must neither build nor operate anything.
   */
  step(session: Session, dt: number, held: boolean, target?: number) {
    const edible = eatsAt(session, target)
    const cue = this.hold.step(dt, held, edible, session.character.satiation.sated)
    if (cue === 'munch') this.feedback.munch()
    else if (cue === 'sated') this.feedback.notice(SATED_NOTICE)
    return edible
  }

  stop() { this.hold.stop() }

  /** Present an item the server confirmed as eaten. */
  eaten() { this.feedback.munch(true) }

  /** Hint once when a confirmed satiation change from `before` to `after` crosses into hunger. */
  observe(before: number, after: number) {
    if (hungerWarning(before, after)) this.feedback.notice(HUNGER_NOTICE)
  }
}
