import type { AbilityId } from './abilities'
import type { CombatStats } from './fighter-stats'

/** The four values a character's strength is derived from. */
export interface Attributes { readonly might: number; readonly finesse: number; readonly insight: number; readonly vigor: number }

export const attributeNames: Readonly<Record<keyof Attributes, string>> = {
  might: 'Kraft', finesse: 'Geschick', insight: 'Einsicht', vigor: 'Ausdauer',
}

/** What a class spends on its abilities and how that pool fills up. */
export interface ResourceDefinition {
  readonly name: string
  readonly color: string
  readonly max: number
  /** Points at the start of a fight and after a return to the start point. */
  readonly start: number
  /** Points gained per second in a fight; negative pools drain. */
  readonly perSecond: number
  /** Points gained per second outside a fight. */
  readonly atRest: number
}

/** An ability of a class with the level that unlocks it; the order is the order of the buttons. */
export interface ClassAbility { readonly ability: AbilityId; readonly level: number }

export interface ClassDefinition {
  readonly name: string
  /** One sentence on how the class fights. */
  readonly role: string
  readonly text: string
  readonly color: string
  readonly base: Attributes
  /** Attribute points gained with every level. */
  readonly growth: Attributes
  readonly armor: number
  readonly armorPerLevel: number
  readonly resource?: ResourceDefinition
  readonly abilities: readonly ClassAbility[]
}

export const classes = {
  /** A character that has not chosen a class yet. */
  wanderer: {
    name: 'Wanderer', role: 'Ohne Klasse', color: '#c9c3b6',
    text: 'Du hast noch keine Klasse gewählt und wehrst dich mit bloßen Händen.',
    base: { might: 6, finesse: 6, insight: 6, vigor: 8 }, growth: { might: .6, finesse: .6, insight: .6, vigor: 1 },
    armor: 10, armorPerLevel: 2, abilities: [{ ability: 'punch', level: 1 }],
  },
  guardian: {
    name: 'Klingenwächter', role: 'Nahkampf · hält stand und bindet Gegner', color: '#d98b4a',
    text: 'Mit Klinge und Schild stellst du dich jedem Gegner in den Weg. Treffer bauen Schwung auf, den du in schwere Schläge steckst.',
    base: { might: 12, finesse: 6, insight: 3, vigor: 13 }, growth: { might: 2.2, finesse: .8, insight: .3, vigor: 2.4 },
    armor: 46, armorPerLevel: 10,
    resource: { name: 'Schwung', color: '#e0a04a', max: 100, start: 0, perSecond: 0, atRest: -4 },
    abilities: [{ ability: 'slash', level: 1 }, { ability: 'heavy-blow', level: 1 }, { ability: 'shield-bash', level: 2 },
      { ability: 'challenge', level: 3 }, { ability: 'whirl', level: 5 }, { ability: 'steadfast', level: 7 }],
  },
  tracker: {
    name: 'Fährtenleser', role: 'Fernkampf · Bogen, Gift und Fallen', color: '#8fbf5a',
    text: 'Du hältst Abstand und triffst aus der Ferne. Jeder Schuss kostet Atem, der sich von selbst wieder füllt.',
    base: { might: 5, finesse: 13, insight: 4, vigor: 9 }, growth: { might: .6, finesse: 2.4, insight: .5, vigor: 1.6 },
    armor: 20, armorPerLevel: 5,
    resource: { name: 'Atem', color: '#9fd66a', max: 100, start: 100, perSecond: 7, atRest: 14 },
    abilities: [{ ability: 'arrow', level: 1 }, { ability: 'aimed-shot', level: 1 }, { ability: 'venom-arrow', level: 2 },
      { ability: 'snare', level: 3 }, { ability: 'arrow-rain', level: 5 }, { ability: 'hawk-eye', level: 7 }],
  },
  weaver: {
    name: 'Leyweber', role: 'Zauber · Feuer, Frost und Sturm', color: '#b48cf0',
    text: 'Du formst die Kraft der Leylinien zu Feuer, Frost und Sturm. Zauber brauchen Zeit und Leykraft, treffen aber am härtesten.',
    base: { might: 3, finesse: 5, insight: 14, vigor: 8 }, growth: { might: .3, finesse: .6, insight: 2.6, vigor: 1.4 },
    armor: 8, armorPerLevel: 2,
    resource: { name: 'Leykraft', color: '#b48cf0', max: 100, start: 100, perSecond: 3.5, atRest: 12 },
    abilities: [{ ability: 'ley-spark', level: 1 }, { ability: 'ember-lance', level: 1 }, { ability: 'frost-bind', level: 2 },
      { ability: 'storm-strike', level: 3 }, { ability: 'ley-surge', level: 5 }, { ability: 'ley-ward', level: 7 }],
  },
  keeper: {
    name: 'Quellhüter', role: 'Heilung · Ranken, Gift und Quellwasser', color: '#5cc2c9',
    text: 'Du heilst dich und andere und hältst Gegner mit Ranken und Nesseln in Schach. Deine Quellkraft füllt sich stetig.',
    base: { might: 4, finesse: 5, insight: 12, vigor: 10 }, growth: { might: .5, finesse: .6, insight: 2.2, vigor: 1.8 },
    armor: 14, armorPerLevel: 3,
    resource: { name: 'Quellkraft', color: '#5cc2c9', max: 100, start: 100, perSecond: 4.5, atRest: 12 },
    abilities: [{ ability: 'thorn-toss', level: 1 }, { ability: 'spring-blessing', level: 1 }, { ability: 'vine-grasp', level: 2 },
      { ability: 'dew-rain', level: 3 }, { ability: 'nettle-swarm', level: 5 }, { ability: 'renewal', level: 7 }],
  },
} as const satisfies Readonly<Record<string, ClassDefinition>>

export type ClassId = keyof typeof classes
/** The classes a player can choose; a wanderer is what a character is before that. */
export const CLASS_IDS = ['guardian', 'tracker', 'weaver', 'keeper'] as const satisfies readonly ClassId[]
export const isClassId = (value: unknown): value is ClassId => typeof value === 'string' && Object.hasOwn(classes, value)
export const classInfo = (id: ClassId): ClassDefinition => classes[id]

/** Most ability buttons a class has. */
export const ABILITY_SLOTS = 6

const BASE_HEALTH = 80
const HEALTH_PER_VIGOR = 10
const BASE_CRIT = .05
const CRIT_PER_FINESSE = .004
const MAX_CRIT = .4

/** The attributes of a character of class `id` at `level`. */
export function classAttributes(id: ClassId, level: number): Attributes {
  const { base, growth } = classes[id]
  const at = (key: keyof Attributes) => Math.round(base[key] + growth[key] * (level - 1))
  return { might: at('might'), finesse: at('finesse'), insight: at('insight'), vigor: at('vigor') }
}

/** What a character of class `id` at `level` brings into a fight. */
export function classStats(id: ClassId, level: number): CombatStats {
  const { might, finesse, insight, vigor } = classAttributes(id, level)
  const { armor, armorPerLevel } = classes[id]
  return {
    level, maxHealth: BASE_HEALTH + vigor * HEALTH_PER_VIGOR,
    power: { melee: might + finesse * .2, ranged: finesse + might * .1, spell: insight },
    crit: Math.min(MAX_CRIT, BASE_CRIT + finesse * CRIT_PER_FINESSE),
    armor: armor + armorPerLevel * (level - 1), resist: {},
  }
}

/** The abilities of class `id` in button order, each with whether a character of `level` has learnt it. */
export function classAbilities(id: ClassId, level: number) {
  return classes[id].abilities.map(({ ability, level: needed }) => ({ ability, level: needed, learnt: level >= needed }))
}
