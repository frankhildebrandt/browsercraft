import { MELEE_RANGE, aura } from '../game/combat/abilities'
import type { AbilityDefinition, AuraDefinition } from '../game/combat/abilities'
import { damageKinds } from '../game/combat/damage'

const seconds = new Intl.NumberFormat('de', { maximumFractionDigits: 1 })

/** The facts of an ability in a few words: reach, cast time, cooldown, cost and the kinds of damage it deals. */
export function abilityFacts(definition: AbilityDefinition, resource?: string) {
  const parts: string[] = []
  if (definition.aim !== 'self') parts.push(definition.range <= MELEE_RANGE + 1 ? 'Nahkampf' : `${definition.range} m`)
  if (definition.radius) parts.push(`Umkreis ${seconds.format(definition.radius)} m`)
  parts.push(definition.cast ? `${seconds.format(definition.cast)} s Wirkzeit` : 'Sofort')
  if (definition.cooldown && !definition.auto) parts.push(`${seconds.format(definition.cooldown)} s Abklingzeit`)
  if (definition.auto) parts.push('wiederholt sich')
  if (definition.cost) parts.push(`${definition.cost} ${resource ?? 'Kraft'}`)
  if (definition.gain) parts.push(`+${definition.gain} ${resource ?? 'Kraft'}`)
  if (definition.effects.some(({ kind }) => kind === 'interrupt')) parts.push('unterbricht Zauber')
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
