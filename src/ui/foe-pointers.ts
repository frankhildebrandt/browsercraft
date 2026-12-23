import type { Pointer } from '../game/combat/bearings'
import { el } from './elements'
import { property, show } from './hud-writes'

/** Arrows around the middle of the view that point at the target and at attackers beside or behind the character. */
export class FoePointers {
  private readonly arrows: HTMLElement[] = []

  constructor(private readonly node: HTMLElement) {}

  render(pointers: readonly Pointer[]) {
    while (this.arrows.length < pointers.length) this.arrows.push(this.arrow())
    this.arrows.forEach((arrow, index) => {
      const pointer = pointers[index]
      show(arrow, Boolean(pointer))
      if (!pointer) return
      property(arrow, '--turn', `${pointer.angle.toFixed(2)}rad`)
      arrow.classList.toggle('target', pointer.target)
    })
  }

  private arrow() {
    const arrow = el('i', 'foe-pointer')
    this.node.append(arrow)
    return arrow
  }
}
