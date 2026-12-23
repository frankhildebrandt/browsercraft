import type { Hazard } from '../game/offshore'
import { by } from './elements'

const titles: Readonly<Record<Hazard, string>> = { foe: 'Du wurdest besiegt', lava: 'Du bist verbrannt', blast: 'Du wurdest zerrissen', sea: 'Du bist ertrunken' }
/** Milliseconds the veil stays at least, so the defeat is taken in, and how long it takes to lift. */
const LEAST = 2_400
const LIFT = 700

/** The dark veil that falls when a character is defeated and lifts at the start point once the land around it is there. */
export class DefeatVeil {
  private readonly node = by('defeat')
  private readonly title = by('defeat-title')
  private readonly foe = by('defeat-foe')
  private fallen = 0
  private timer?: number

  fall(cause: Hazard) {
    window.clearTimeout(this.timer)
    this.title.textContent = titles[cause]
    this.foe.textContent = ''
    this.node.classList.remove('lifting')
    this.node.hidden = false
    this.fallen = performance.now()
  }

  /** Tell who struck the character down, as soon as that is known. */
  blame(foe: string) { this.foe.textContent = foe }

  /** Let the character see again, at the earliest after a moment. */
  lift() {
    if (this.node.hidden) return
    window.clearTimeout(this.timer)
    this.timer = window.setTimeout(() => {
      this.node.classList.add('lifting')
      this.timer = window.setTimeout(() => { this.node.hidden = true }, LIFT)
    }, Math.max(0, LEAST - (performance.now() - this.fallen)))
  }
}
