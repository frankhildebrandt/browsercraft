import { MELEE_RANGE, ability, aura } from '../game/combat/abilities'
import type { AbilityDefinition, AuraDefinition } from '../game/combat/abilities'
import { CLASS_IDS, attributeNames, classAbilities, classAttributes, classInfo, classStats } from '../game/combat/classes'
import type { Attributes, ClassDefinition, ClassId } from '../game/combat/classes'
import type { CharacterSheet } from '../game/combat/combat-control'
import { damageKinds } from '../game/combat/damage'
import { MAX_LEVEL } from '../game/combat/progress'
import { abilityIcon, tintAbility } from './combat-icons'
import { button, by, el } from './elements'

export const classSheetLayout = `
  <section id="classes" class="screen centered" aria-labelledby="classes-title" hidden>
    <div class="panel class-panel">
      <header class="panel-head">
        <div><p id="classes-character" class="eyebrow"></p><h2 id="classes-title" tabindex="-1">Klasse und Fähigkeiten</h2></div>
        <button id="classes-close" type="button" aria-keyshortcuts="C Escape">Schließen</button>
      </header>
      <p id="classes-note" class="muted" role="status"></p>
      <div id="classes-list" class="class-list"></div>
      <p class="muted class-keys"><kbd>Linksklick</kbd> Ziel angreifen · <kbd>Tab</kbd> nächstes Ziel · <kbd>X</kbd> Kampfleiste · <kbd>1</kbd>–<kbd>6</kbd> Fähigkeiten · <kbd>C</kbd> dieser Bogen</p>
    </div>
  </section>
`

const seconds = new Intl.NumberFormat('de', { maximumFractionDigits: 1 })

/** The facts of an ability in a few words: reach, cast time, cooldown, cost and the kinds of damage it deals. */
function facts(definition: AbilityDefinition, resource?: string) {
  const parts: string[] = []
  if (definition.aim !== 'self') parts.push(definition.range <= MELEE_RANGE + 1 ? 'Nahkampf' : `${definition.range} m`)
  if (definition.radius) parts.push(`Umkreis ${seconds.format(definition.radius)} m`)
  parts.push(definition.cast ? `${seconds.format(definition.cast)} s Wirkzeit` : 'Sofort')
  if (definition.cooldown && !definition.auto) parts.push(`${seconds.format(definition.cooldown)} s Abklingzeit`)
  if (definition.auto) parts.push('wiederholt sich')
  if (definition.cost) parts.push(`${definition.cost} ${resource ?? 'Kraft'}`)
  if (definition.gain) parts.push(`+${definition.gain} ${resource ?? 'Kraft'}`)
  const kinds = new Set<string>()
  for (const effect of definition.effects) {
    if (effect.kind === 'damage') kinds.add(damageKinds[effect.type].name)
    else if (effect.kind === 'aura') {
      const { tick }: AuraDefinition = aura(effect.aura)
      if (tick?.damage) kinds.add(damageKinds[tick.damage.type].name)
    }
  }
  if (kinds.size) parts.push(`Schaden: ${[...kinds].join(', ')}`)
  return parts.join(' · ')
}

/**
 * The screen on which a player reads about the classes and chooses one: every class with its attributes at the
 * character's level, its resource and its abilities with the level that unlocks them.
 */
export class ClassSheet {
  private readonly list = by('classes-list')
  private signature = ''

  constructor(close: () => void, private readonly choose: (id: ClassId) => void) {
    by('classes-close').addEventListener('click', close)
  }

  /** Show the classes for a character; the cards are rebuilt only when something they show changed. */
  show(state: CharacterSheet, character: string) {
    const { classId, level, xp, xpNeeded, survival, fighting } = state
    const chosen = classId !== 'wanderer'
    by('classes-character').textContent = `${character} · Stufe ${level}${xpNeeded ? ` · ${xp} / ${xpNeeded} EP` : level >= MAX_LEVEL ? ' · Höchste Stufe' : ''}`
    by('classes-note').textContent = !survival ? 'Klassen, Kämpfe und Erfahrung gibt es im Survival-Modus. Im freien Bauen lassen dich die Mobs in Ruhe.'
      : fighting ? 'Du bist im Kampf. Die Klasse wechselst du, sobald er vorbei ist.'
      : chosen ? 'Du kannst die Klasse außerhalb eines Kampfes jederzeit wechseln. Stufe und Erfahrung behältst du.'
      : 'Wähle eine Klasse. Sie bestimmt deine Werte, deine Kraftquelle und deine sechs Fähigkeiten.'
    const signature = JSON.stringify([classId, level, survival, fighting])
    if (signature === this.signature) return
    this.signature = signature
    this.list.replaceChildren(...CLASS_IDS.map(id => this.card(id, state)))
  }

  private card(id: ClassId, { classId, level, survival, fighting }: CharacterSheet) {
    const info: ClassDefinition = classInfo(id)
    const card = el('article', id === classId ? 'class-card chosen' : 'class-card')
    card.style.setProperty('--class', info.color)
    const head = el('header')
    head.append(el('h3', '', info.name), el('span', 'class-role', info.role))
    const attributes: Attributes = classAttributes(id, level)
    const stats = classStats(id, level)
    const values = el('dl', 'class-values')
    const value = (name: string, text: string) => {
      const row = el('div')
      row.append(el('dt', '', name), el('dd', '', text))
      values.append(row)
    }
    for (const key of Object.keys(attributeNames) as (keyof Attributes)[]) value(attributeNames[key], String(attributes[key]))
    value('Leben', String(stats.maxHealth))
    value('Rüstung', String(Math.round(stats.armor)))
    if (info.resource) value('Kraftquelle', info.resource.name)
    const skills = el('ol', 'class-abilities')
    for (const { ability: abilityId, level: needed, learnt } of classAbilities(id, level)) {
      const definition: AbilityDefinition = ability(abilityId)
      const item = el('li', learnt ? 'learnt' : 'locked')
      const icon = el('span', 'ability-picture')
      icon.innerHTML = abilityIcon(definition.icon)
      tintAbility(icon, abilityId)
      const text = el('div')
      const title = el('strong', '', definition.name)
      if (!learnt) title.append(el('small', '', ` ab Stufe ${needed}`))
      text.append(title, el('p', '', definition.text), el('small', 'muted', facts(definition, info.resource?.name)))
      item.append(icon, text)
      skills.append(item)
    }
    const pick = button(id === classId ? 'Deine Klasse' : `${info.name} wählen`, () => this.choose(id), id === classId ? '' : 'primary')
    pick.disabled = id === classId || !survival || fighting
    card.append(head, el('p', 'class-text', info.text), values, skills, pick)
    return card
  }
}
