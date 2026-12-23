import { by } from './elements'
import { flash } from './hud-writes'

/** Milliseconds a place is not announced again after it was, and how long the banner shows. */
const REMEMBERED = 240_000
const SHOWN = 4_200

/** Announces the island and the places on it in large letters as the player enters them. */
export class PlaceBanner {
  private readonly node = by('place-banner')
  private readonly name = by('place-name')
  private readonly detail = by('place-detail')
  private readonly announced = new Map<string, number>()
  private current = ''
  private timer?: number

  /** The player is at `name`, a part of `detail`; the banner shows when that is news. */
  enter(name: string, detail: string, now = performance.now()) {
    const place = `${detail}·${name}`
    if (place === this.current) return
    this.current = place
    const before = this.announced.get(place)
    this.announced.set(place, now)
    if (before !== undefined && now - before < REMEMBERED) return
    window.clearTimeout(this.timer)
    this.name.textContent = name
    this.detail.textContent = detail
    this.node.hidden = false
    flash(this.node, 'fresh')
    this.timer = window.setTimeout(() => { this.node.hidden = true }, SHOWN)
  }
}
