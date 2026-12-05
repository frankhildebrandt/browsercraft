/**
 * The kinds of damage of the combat system. A new kind only needs an entry here: its German name, the colour of its
 * combat text and whether armour protects against it. Everything else refers to kinds by their key.
 */
export const damageKinds = {
  blunt: { name: 'Wucht', color: '#f1e6d0', physical: true },
  blade: { name: 'Klinge', color: '#f4f4f4', physical: true },
  pierce: { name: 'Stich', color: '#e9dfb4', physical: true },
  fire: { name: 'Feuer', color: '#ff9340', physical: false },
  frost: { name: 'Frost', color: '#93d8ff', physical: false },
  storm: { name: 'Sturm', color: '#ffe766', physical: false },
  venom: { name: 'Gift', color: '#a4e35c', physical: false },
  ley: { name: 'Ley', color: '#cfa8ff', physical: false },
} as const

export type DamageKind = keyof typeof damageKinds
export const DAMAGE_KINDS = Object.keys(damageKinds) as readonly DamageKind[]

/**
 * Share of each kind of damage a fighter shrugs off, from -1 to 1: .5 halves it, a negative share is a weakness
 * that lets more of it through.
 */
export type Resistances = Partial<Readonly<Record<DamageKind, number>>>

/** The part of a fighter that decides how much of a hit gets through. */
export interface Defence {
  readonly armor: number
  readonly resist: Resistances
}

/** Armour never blocks more than this share of a physical hit. */
const ARMOR_CAP = .75
const MAX_RESIST = .9

/** Share of a physical hit that `armor` blocks against an attacker of `level`: the same armour protects less at higher levels. */
export function armorShare(armor: number, level: number) {
  if (armor <= 0) return 0
  return Math.min(ARMOR_CAP, armor / (armor + 60 + 14 * level))
}

/**
 * What is left of `amount` damage of `kind` once it meets a defence: armour blocks physical kinds, and the
 * resistance or weakness of the defender applies to every kind.
 */
export function mitigate(amount: number, kind: DamageKind, { armor, resist }: Defence, attackerLevel: number) {
  const blocked = damageKinds[kind].physical ? armorShare(armor, attackerLevel) : 0
  const resisted = Math.max(-1, Math.min(MAX_RESIST, resist[kind] ?? 0))
  return Math.max(0, amount * (1 - blocked) * (1 - resisted))
}
