import { formatTaler, formatTalerChange } from '../game/wallet/taler-format'
import { by, el } from './elements'

const FLOAT_TIME = 1_700
const chips = ['hud-taler', 'inventory-taler'] as const

/** Shows the player's Würfeltaler balance in the HUD and the inventory header and floats each change above it. */
export class TalerDisplay {
  /** Show `balance` without announcing a change, e.g. after joining an island. */
  show(balance: number) {
    for (const id of chips) {
      const chip = by(id)
      chip.hidden = false
      chip.setAttribute('aria-label', `${formatTaler(balance)} Würfeltaler`)
      by(`${id}-value`).textContent = formatTaler(balance)
    }
  }

  /** Show the new `balance` and float the `change` that led to it above every balance chip. */
  change(balance: number, change: number) {
    this.show(balance)
    for (const id of chips) by(id).append(floatingChange(change))
  }
}

/** A short-lived "+35 Taler" or "−20 Taler" label that rises from its chip and removes itself. */
function floatingChange(change: number) {
  const label = el('span', `taler-float${change < 0 ? ' taler-loss' : ''}`, formatTalerChange(change))
  label.setAttribute('aria-hidden', 'true')
  window.setTimeout(() => label.remove(), FLOAT_TIME)
  return label
}
