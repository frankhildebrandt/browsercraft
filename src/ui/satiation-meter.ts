import { HUNGRY } from '../game/food/satiation'
import type { Session } from '../game/session'
import type { ElementCache } from './element-cache'

/** Below this level the next meal is worth thinking of. */
const PECKISH = 60
/** Seconds the meter stays after a meal. */
const MEAL_SECONDS = 5

/** The satiation of a survival character beside the hotbar, out of the way while it is well fed. */
export class SatiationMeter {
  private value = Infinity
  private until = 0

  /** Show the meter at `now`, in seconds, while food is running low or was just eaten; it turns warm and pulses while hungry. */
  render(dom: ElementCache, { creative, character }: Session, now = performance.now() / 1000) {
    const { value } = character.satiation
    if (value > this.value) this.until = now + MEAL_SECONDS
    this.value = value
    const meter = dom.get('satiation-meter')
    meter.hidden = creative || value >= PECKISH && now >= this.until
    if (meter.hidden) return
    dom.get<HTMLProgressElement>('satiation-bar').value = value
    dom.text('satiation-value', `${Math.ceil(value)} %`)
    meter.classList.toggle('hungry', value < HUNGRY)
  }
}
