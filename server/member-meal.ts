import { MEAL_SECONDS, selectedFood } from '../src/game/food/meal'
import type { Session } from '../src/game/session'

/** Seconds an eat request stays valid without a fresh input, like a held mining action. */
const REQUEST_SECONDS = .18

export type MealOutcome = 'eaten' | 'sated'

/**
 * Authoritative eating of one connected survival player. A meal only counts server time while fresh inputs keep
 * asking to eat the same food in the selected slot, so a client cannot eat faster than one item per meal time.
 */
export class MemberMeal {
  private request = 0
  private elapsed = 0
  private item?: number
  private refused = false

  /** Record whether the latest input holds the eat action. */
  hold(eating: boolean) {
    this.request = eating ? REQUEST_SECONDS : 0
  }

  stop() {
    this.request = this.elapsed = 0
    this.item = undefined
    this.refused = false
  }

  /** Advance the meal by `dt`; eats one item from the selected slot once the meal time has passed. */
  step(session: Session, dt: number): MealOutcome | undefined {
    this.request -= dt
    const food = this.request > 0 ? selectedFood(session) : undefined
    if (!food) {
      this.stop()
      return
    }
    if (food.item !== this.item) {
      this.item = food.item
      this.elapsed = 0
    }
    const { satiation, inventory } = session.character
    if (satiation.sated) return this.refuse()
    this.elapsed += dt
    if (this.elapsed < MEAL_SECONDS || !inventory.consume(session.selected, food.item)) return
    this.elapsed = 0
    satiation.eat(food.nutrition)
    return 'eaten'
  }

  /** Refuse a sated player once per hold. */
  private refuse(): MealOutcome | undefined {
    this.elapsed = 0
    if (this.refused) return
    this.refused = true
    return 'sated'
  }
}
