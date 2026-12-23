import { aura } from '../game/combat/abilities'
import type { AuraDefinition } from '../game/combat/abilities'
import type { AuraView } from '../game/combat/combat-client'
import { auraIcon, tintAura } from './combat-icons'
import { el } from './elements'
import { clampShare, countdown, property, write } from './hud-writes'

/** An effect that lasts longer than this many seconds shows no countdown. */
const LASTING = 600
/** In its last seconds an effect blinks. */
const ENDING = 3

/** The lasting effects on a fighter as small pictures, each with a clock that runs over it and the seconds it still holds. */
export class AuraIcons {
  private key = ''

  constructor(private readonly list: HTMLElement) {}

  /** Show `auras`; the pictures are rebuilt only when an effect comes or goes. */
  render(auras: readonly AuraView[]) {
    const key = auras.map(({ id }) => id).join()
    if (key !== this.key) {
      this.key = key
      this.list.replaceChildren(...auras.map(view => this.icon(view)))
    }
    auras.forEach(({ id, left }, index) => {
      const item = this.list.children[index] as HTMLElement
      const lasting = left > LASTING
      property(item, '--spent', lasting ? '0' : (1 - clampShare(left / aura(id).duration)).toFixed(2))
      item.classList.toggle('ending', left < ENDING)
      write(item.lastElementChild as HTMLElement, lasting ? '' : countdown(left))
    })
  }

  private icon({ id }: AuraView) {
    const { name, harmful, empowers }: AuraDefinition = aura(id)
    const item = el('li', empowers ? 'aura lucky' : harmful ? 'aura harmful' : 'aura')
    item.title = name
    tintAura(item, id)
    item.innerHTML = `<i class="aura-picture">${auraIcon(id)}</i>`
    item.append(el('b'))
    return item
  }
}
