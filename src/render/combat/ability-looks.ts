import { ability } from '../../game/combat/abilities'
import type { AbilityDefinition, AbilityId, AuraId } from '../../game/combat/abilities'
import type { DamageKind } from '../../game/combat/damage'

/** What an effect is made of: the kinds of damage, and what heals or protects. */
export type School = DamageKind | 'life' | 'guard'

/** Colours of a school: the hot middle, the glow around it and dull bits that fly off, if any. */
export interface SchoolLook { readonly core: number; readonly glow: number; readonly bits?: number }

export const schoolLooks: Readonly<Record<School, SchoolLook>> = {
  blunt: { core: 0xffe9c2, glow: 0xd59a52, bits: 0x8d7a63 },
  blade: { core: 0xffffff, glow: 0xa9c8ff, bits: 0x8e2f2a },
  pierce: { core: 0xfff3c8, glow: 0xe0b45c, bits: 0x8e2f2a },
  fire: { core: 0xffd27a, glow: 0xff5a14, bits: 0x3a2f2b },
  frost: { core: 0xe6fbff, glow: 0x4fb4ff, bits: 0xcdeeff },
  storm: { core: 0xffffff, glow: 0x8fa8ff },
  venom: { core: 0xd8ff8a, glow: 0x55c423, bits: 0x4c7a2a },
  ley: { core: 0xf6dcff, glow: 0x9a4dff },
  life: { core: 0xfff6c0, glow: 0x4fe08a },
  guard: { core: 0xfff0c0, glow: 0xffb43c },
}

/** How a figure moves its body for an ability. */
export type Gesture = 'slash' | 'smash' | 'bash' | 'spin' | 'shoot' | 'release' | 'raise'
/** How a figure holds itself while it casts. */
export type Hold = 'aim' | 'channel'
/** What is seen where an ability with an area lands. */
export type AreaShape = 'whirl' | 'arrows' | 'nova' | 'swarm' | 'quake' | 'shards' | 'flames' | 'wave'

export interface AbilityLook {
  readonly school: School
  readonly hold: Hold
  readonly gesture: Gesture
  /** A flash from the sky instead of something that flies. */
  readonly sky?: true
  readonly area: AreaShape
  /** How heavy it lands: scales sparks, light and tremble. */
  readonly weight: number
}

const areas: Readonly<Partial<Record<School, AreaShape>>> = { frost: 'shards', fire: 'flames', venom: 'swarm', ley: 'nova' }

/** Where an ability looks different from what its school and delivery suggest. */
const special: Readonly<Partial<Record<AbilityId, Partial<AbilityLook>>>> = {
  'heavy-blow': { gesture: 'smash', weight: 1.7 },
  'shield-bash': { gesture: 'bash', weight: 1.4 },
  'challenge': { gesture: 'raise', school: 'guard' },
  'whirl': { gesture: 'spin', area: 'whirl', weight: 1.3 },
  'steadfast': { gesture: 'raise', school: 'guard' },
  'aimed-shot': { weight: 1.7 },
  'venom-arrow': { school: 'venom' },
  'arrow-rain': { area: 'arrows', weight: .8 },
  'hawk-eye': { gesture: 'raise', school: 'guard' },
  'ember-lance': { weight: 1.7 },
  'storm-strike': { sky: true, gesture: 'raise', weight: 1.6 },
  'ley-surge': { gesture: 'raise', weight: 1.2 },
  'ley-ward': { gesture: 'raise', school: 'ley' },
  'vine-grasp': { gesture: 'raise' },
  'nettle-swarm': { weight: .8 },
  'renewal': { gesture: 'raise', weight: 1.6 },
  'tide-surge': { area: 'wave' },
}

const auraSchools: Readonly<Partial<Record<AuraId, School>>> = { 'steadfast': 'guard', 'hawk-eye': 'guard', 'ley-ward': 'ley', 'dew-rain': 'life',
  'snared': 'blunt', 'vine-grasp': 'venom', 'nettles': 'venom', 'frost-bind': 'frost', 'smoulder': 'fire' }

function schoolOf({ effects }: AbilityDefinition): School {
  for (const effect of effects) {
    if (effect.kind === 'damage') return effect.type
    if (effect.kind === 'heal') return 'life'
    if (effect.kind === 'aura') return auraSchools[effect.aura] ?? 'guard'
  }
  return 'guard'
}

/** How the ability `id` looks: from its school and delivery, unless it has a look of its own. */
export function abilityLook(id: AbilityId): AbilityLook {
  const definition: AbilityDefinition = ability(id)
  const { delivery } = definition
  const school = schoolOf(definition)
  return {
    school, hold: delivery === 'ranged' ? 'aim' : 'channel',
    gesture: delivery === 'melee' ? 'slash' : delivery === 'ranged' ? 'shoot' : 'release',
    area: areas[school] ?? 'quake', weight: 1, ...special[id],
  }
}
