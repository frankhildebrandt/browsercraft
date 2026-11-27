import { HUNGRY } from '../game/food/satiation'
import type { Session } from '../game/session'
import type { ElementCache } from './element-cache'

/** Show a survival character's satiation beside the hotbar; the bar turns warm and pulses while hungry. */
export function renderSatiation(dom: ElementCache, session: Session) {
  const meter = dom.get('satiation-meter')
  meter.hidden = session.creative
  if (session.creative) return
  const { value } = session.character.satiation
  dom.get<HTMLProgressElement>('satiation-bar').value = value
  dom.text('satiation-value', `${Math.ceil(value)} %`)
  meter.classList.toggle('hungry', value < HUNGRY)
}
