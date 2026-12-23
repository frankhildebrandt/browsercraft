import type { AllyView } from '../game/combat/allies'
import type { ClassId } from '../game/combat/classes'
import { el } from './elements'
import { show } from './hud-writes'
import { classCrest } from './portraits'
import { UnitFrame } from './unit-frame'

/** The small frames of the companions below the own one: who they are, how they are and whether friendly spells reach them. */
export class AllyFrames {
  private readonly frames = new Map<string, UnitFrame>()

  constructor(private readonly node: HTMLElement) {}

  render(allies: readonly AllyView[]) {
    show(this.node, allies.length > 0)
    this.drop(allies)
    for (const { id, name, classId, level, health, maxHealth, fighting, near, chosen } of allies) {
      const frame = this.frameOf(id)
      frame.render({ portrait: classId, name, level, detail: health > 0 ? '' : 'Besiegt', health, maxHealth, auras: [] })
      const { classList } = frame.node
      classList.toggle('fighting', fighting)
      classList.toggle('far', !near)
      classList.toggle('chosen', chosen)
      classList.toggle('wounded', health < maxHealth * .4)
    }
  }

  private frameOf(id: string) {
    let frame = this.frames.get(id)
    if (!frame) {
      frame = new UnitFrame(el('section', 'unit-frame ally'), crest => classCrest(crest as ClassId))
      this.node.append(frame.node)
      this.frames.set(id, frame)
    }
    return frame
  }

  /** Remove the frames of companions who left. */
  private drop(allies: readonly AllyView[]) {
    if (this.frames.size === allies.length && allies.every(({ id }) => this.frames.has(id))) return
    for (const [id, { node }] of this.frames) {
      if (allies.some(ally => ally.id === id)) continue
      node.remove()
      this.frames.delete(id)
    }
  }
}
