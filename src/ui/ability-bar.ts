import { GLOBAL_COOLDOWN } from '../game/combat/abilities'
import { classInfo } from '../game/combat/classes'
import type { ClassDefinition, ClassId } from '../game/combat/classes'
import type { AbilityButton, CombatView } from '../game/combat/combat-client'
import { abilityFacts } from './ability-facts'
import { abilityIcon, tintAbility } from './combat-icons'
import { el } from './elements'
import { clampShare, countdown, flash, property, write } from './hud-writes'

interface Button { readonly node: HTMLElement; readonly wait: HTMLElement }

/** The buttons of a class with their cooldowns, costs and what makes them light up. */
export class AbilityBar {
  private readonly hint = el('span', 'ability-hint')
  private buttons: Button[] = []
  private key = ''

  /** `use` hears of a click on a button. */
  constructor(private readonly node: HTMLElement, private readonly use: (slot: number) => void) {}

  /** Show the buttons of a character; they are rebuilt only when it learns something or changes its class. */
  render({ classId, buttons }: CombatView, active: boolean) {
    const key = `${classId}:${buttons.map(({ learnt }) => Number(learnt)).join('')}`
    if (key !== this.key) {
      this.key = key
      this.buttons = buttons.map(button => this.build(button, classId))
      this.node.replaceChildren(...this.buttons.map(({ node }) => node), this.hint)
    }
    this.node.classList.toggle('active', active)
    write(this.hint, active ? 'X · Werkzeugleiste' : 'X · Kampfleiste')
    buttons.forEach((button, index) => this.update(this.buttons[index], button))
  }

  /** Answer a key press at once: the button goes down, and shakes its head when the ability is `refused`. */
  press(slot: number, refused: boolean) {
    const button = this.buttons[slot]
    if (button) flash(button.node, refused ? 'refused' : 'pressed')
  }

  /** Bring a button up to date; the global cooldown only sweeps over it, numbers belong to the ability's own. */
  private update({ node, wait }: Button, button: AbilityButton) {
    const before = node.dataset.state
    const state = !button.learnt ? 'locked' : button.wait > 0 ? 'wait' : button.affordable ? 'ready' : 'poor'
    if (before !== state) node.dataset.state = state
    if (before === 'wait' && state === 'ready') flash(node, 'done')
    node.classList.toggle('repeating', button.active)
    node.classList.toggle('queued', button.queued)
    node.classList.toggle('lucky', button.empowered)
    node.classList.toggle('timely', button.timely && state === 'ready')
    node.classList.toggle('far', !button.inRange)
    property(node, '--wait', (button.wait > 0 ? clampShare(button.wait / Math.max(.05, button.span)) : 0).toFixed(3))
    const own = button.wait > 0 && button.span > GLOBAL_COOLDOWN
    write(wait, button.learnt ? own ? countdown(button.wait) : '' : `St. ${button.level}`)
  }

  private build(button: AbilityButton, classId: ClassId): Button {
    const { slot, id, definition } = button
    const node = el('div', 'ability')
    tintAbility(node, id)
    node.innerHTML = abilityIcon(definition.icon)
    const wait = el('span', 'ability-wait')
    node.append(el('i', 'ability-sweep'), el('span', 'ability-key', String(slot + 1)), wait)
    if (definition.cost) node.append(el('span', 'ability-cost', String(definition.cost)))
    node.append(this.tip(button, classId))
    node.addEventListener('pointerdown', event => {
      event.preventDefault()
      this.use(slot)
    })
    return { node, wait }
  }

  /** What a button does, shown while the mouse rests on it. */
  private tip({ definition, level, learnt }: AbilityButton, classId: ClassId) {
    const { resource }: ClassDefinition = classInfo(classId), tip = el('div', 'ability-tip')
    tip.setAttribute('role', 'tooltip')
    tip.append(el('strong', '', definition.name), el('small', '', abilityFacts(definition, resource?.name)), el('p', '', definition.text))
    if (!learnt) tip.append(el('em', '', `Lernst du auf Stufe ${level}.`))
    return tip
  }
}
