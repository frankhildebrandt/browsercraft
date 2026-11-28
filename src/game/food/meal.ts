import type { FoodPlant } from '../../blocks/families/forage-block'
import { foodByItem } from '../../world/foods'
import { operatesBlock } from '../interaction/operated-block'
import type { Session } from '../session'

/** Seconds the eat action has to be held to finish one food item. */
export const MEAL_SECONDS = 1.1
export const SATED_NOTICE = 'Du bist satt.'
export const HUNGER_NOTICE = 'Du hast Hunger.'

/** The food in a survival character's selected slot; free building and creative have nothing to eat. */
export function selectedFood(session: Session): FoodPlant | undefined {
  if (session.creative) return
  const stack = session.inventory.slots[session.selected]
  return stack ? foodByItem.get(stack.id) : undefined
}

/** Whether holding the use action eats: food is selected and the crosshair is not on a block the action operates. */
export function eatsAt(session: Session, target?: number) {
  return selectedFood(session) !== undefined && (target === undefined || !operatesBlock(target))
}
