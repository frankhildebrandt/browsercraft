import { expect, test } from 'vitest'
import { ABILITY_IDS, AURA_IDS, ability, aura } from '../src/game/combat/abilities'
import type { Strike } from '../src/game/combat/abilities'
import { DAMAGE_KINDS, armorShare, damageKinds, mitigate } from '../src/game/combat/damage'
import { Fighter, connects, mendAmount, strikeDamage, tickDamage } from '../src/game/combat/fighter'
import type { CombatStats } from '../src/game/combat/fighter-stats'

const stats = (change: Partial<CombatStats> = {}): CombatStats => ({
  level: 5, maxHealth: 200, power: { melee: 20, ranged: 20, spell: 20 }, crit: 0, armor: 0, resist: {}, ...change,
})
/** A roll that always lands in the middle: no critical hit, no miss, no spread. */
const even = () => .5

test('every kind of damage has a name and a colour, and only weapons are stopped by armour', () => {
  expect(DAMAGE_KINDS).toEqual(['blunt', 'blade', 'pierce', 'fire', 'frost', 'storm', 'venom', 'ley'])
  for (const kind of DAMAGE_KINDS) {
    expect(damageKinds[kind].name.length).toBeGreaterThan(2)
    expect(damageKinds[kind].color).toMatch(/^#[0-9a-f]{6}$/)
  }
  expect(DAMAGE_KINDS.filter(kind => damageKinds[kind].physical)).toEqual(['blunt', 'blade', 'pierce'])
})

test('armour blocks a growing but capped share of physical damage and protects less against higher levels', () => {
  expect(armorShare(0, 1)).toBe(0)
  expect(armorShare(-5, 1)).toBe(0)
  expect(armorShare(74, 1)).toBeCloseTo(.5)
  expect(armorShare(74, 10)).toBeLessThan(armorShare(74, 1))
  expect(armorShare(1e6, 1)).toBe(.75)
  const armoured = { armor: 74, resist: {} }
  expect(mitigate(100, 'blade', armoured, 1)).toBeCloseTo(50)
  expect(mitigate(100, 'fire', armoured, 1)).toBe(100)
})

test('resistances shrug damage off and weaknesses let more of it through', () => {
  const beetle = { armor: 0, resist: { blade: .35, blunt: -.3, fire: 5, frost: -9 } }
  expect(mitigate(100, 'blade', beetle, 1)).toBeCloseTo(65)
  expect(mitigate(100, 'blunt', beetle, 1)).toBeCloseTo(130)
  expect(mitigate(100, 'venom', beetle, 1)).toBe(100)
  // Nothing is fully immune, and a weakness at most doubles the damage.
  expect(mitigate(100, 'fire', beetle, 1)).toBeCloseTo(10)
  expect(mitigate(100, 'frost', beetle, 1)).toBeCloseTo(200)
  expect(mitigate(-20, 'ley', beetle, 1)).toBe(0)
})

test('a strike scales with attack power, spreads a little, can be critical and always does some damage', () => {
  const strike: Strike = { type: 'blade', base: 4, scale: 1 }
  const attacker = new Fighter(stats()), defender = new Fighter(stats())
  expect(strikeDamage(strike, 20, attacker, defender, even)).toEqual({ amount: 24, critical: false })
  const low = strikeDamage(strike, 20, attacker, defender, () => 0), high = strikeDamage(strike, 20, attacker, defender, () => .999)
  expect(low.amount).toBeLessThan(24)
  expect(high.amount).toBeGreaterThan(24)
  expect(high.amount / low.amount).toBeLessThan(1.25)

  const lucky = new Fighter(stats({ crit: 1 }))
  expect(strikeDamage(strike, 20, lucky, defender, even)).toEqual({ amount: 36, critical: true })
  const wall = new Fighter(stats({ armor: 1e6, resist: { blade: .9 } }))
  expect(strikeDamage({ type: 'blade', base: 0, scale: 0 }, 0, attacker, wall, even).amount).toBe(1)
})

test('the auras of both fighters change what a hit does', () => {
  const strike: Strike = { type: 'fire', base: 0, scale: 5 }
  const attacker = new Fighter(stats()), defender = new Fighter(stats())
  attacker.gain('hawk-eye', 0, 0, 5, 'a')
  expect(strikeDamage(strike, 20, attacker, defender, even).amount).toBe(125)
  defender.gain('steadfast', 0, 0, 5, 'b')
  expect(strikeDamage(strike, 20, attacker, defender, even).amount).toBe(75)
  expect(attacker.factor('dealt')).toBe(1.25)
  expect(defender.factor('taken')).toBe(.6)
  expect(defender.factor('haste')).toBe(1)
})

test('higher targets are harder to hit and weaker ones are hit almost always', () => {
  const misses = (attacker: number, defender: number) => {
    let missed = 0
    for (let step = 0; step < 1000; step++) if (!connects(attacker, defender, () => step / 1000)) missed++
    return missed / 1000
  }
  expect(misses(5, 5)).toBeCloseTo(.04, 2)
  expect(misses(5, 8)).toBeCloseTo(.13, 2)
  expect(misses(8, 5)).toBe(0)
  expect(misses(1, 15)).toBeCloseTo(.4, 2)
})

test('an aura ticks with the strength it was applied with, is refreshed by a second cast and ends on time', () => {
  const victim = new Fighter(stats({ armor: 74 }))
  victim.gain('smoulder', 10, 30, 1, 'weaver')
  expect(victim.has('smoulder')).toBe(true)
  expect(victim.dueTicks(11.9)).toEqual([])
  const [tick] = victim.dueTicks(12)
  expect(tick.id).toBe('smoulder')
  // Fire ignores armour: 2 + .26 × 30.
  expect(tickDamage(aura('smoulder').tick!.damage!, tick, victim)).toBe(10)
  // Two ticks that fell due at once are both paid.
  expect(victim.dueTicks(16)).toHaveLength(2)

  victim.gain('smoulder', 17, 50, 1, 'weaver')
  expect(victim.auras).toHaveLength(1)
  expect(victim.auras[0]).toMatchObject({ until: 25, power: 50 })
  victim.expire(24.9)
  expect(victim.has('smoulder')).toBe(true)
  victim.expire(25)
  expect(victim.has('smoulder')).toBe(false)
  expect(victim.dueTicks(40)).toEqual([])
})

test('a periodic hit that armour blocks is weaker, and healing scales with spell power', () => {
  const bearer = new Fighter(stats({ armor: 74 }))
  bearer.gain('rend', 0, 20, 1, 7)
  const [tick] = bearer.dueTicks(2)
  // Blade: (1 + .22 × 20) halved by the armour against a level 1 attacker.
  expect(tickDamage(aura('rend').tick!.damage!, tick, bearer)).toBe(3)
  expect(mendAmount({ base: 22, scale: 2.2 }, 14)).toBe(53)
  expect(mendAmount({ base: 0, scale: 0 }, 0)).toBe(1)
})

test('slows, roots and stuns take the feet, and only harmful effects are cleansed', () => {
  const fighter = new Fighter(stats())
  expect(fighter.pace).toBe(1)
  expect(fighter.stunned).toBe(false)
  fighter.gain('frost-bind', 0, 0, 1, 'x')
  expect(fighter.pace).toBe(.5)
  fighter.gain('chilled', 0, 0, 1, 3)
  expect(fighter.pace).toBe(.5)
  fighter.gain('snared', 0, 0, 1, 'x')
  expect(fighter.pace).toBe(0)
  fighter.gain('steadfast', 0, 0, 1, 'self')
  fighter.cleanse()
  expect(fighter.auras.map(({ id }) => id)).toEqual(['steadfast'])
  expect(fighter.pace).toBe(1)
  fighter.gain('dazed', 0, 0, 1, 'x')
  expect(fighter.stunned).toBe(true)
  expect(fighter.pace).toBe(0)
  fighter.cleanse(true)
  expect(fighter.auras).toEqual([])
})

test('cooldowns run per ability and are reset as a whole', () => {
  const fighter = new Fighter(stats())
  expect(fighter.isReady('heavy-blow', 0)).toBe(true)
  fighter.startCooldown('heavy-blow', 10, 6)
  expect(fighter.isReady('heavy-blow', 15.9)).toBe(false)
  expect(fighter.cooldownLeft('heavy-blow', 12)).toBe(4)
  expect(fighter.isReady('slash', 12)).toBe(true)
  expect(fighter.isReady('heavy-blow', 16)).toBe(true)
  expect(fighter.cooldownLeft('heavy-blow', 99)).toBe(0)
  fighter.startCooldown('whirl', 10, 10)
  fighter.resetCooldowns()
  expect(fighter.isReady('whirl', 10)).toBe(true)
})

test('every ability is well formed: it deals a known kind of damage, names existing effects and has a sane shape', () => {
  for (const id of ABILITY_IDS) {
    const definition = ability(id)
    expect(definition.name.length, id).toBeGreaterThan(2)
    expect(definition.cast, id).toBeGreaterThanOrEqual(0)
    expect(definition.cooldown, id).toBeGreaterThanOrEqual(0)
    expect(definition.cost, id).toBeGreaterThanOrEqual(0)
    expect(definition.effects.length, id).toBeGreaterThan(0)
    if (definition.aim === 'enemy') expect(definition.range, id).toBeGreaterThan(0)
    // An area needs a place to land, and only an area has one.
    expect(Boolean(definition.radius), id).toBe(Boolean(definition.center))
    if (definition.center === 'target') expect(definition.aim, id).toBe('enemy')
    if (definition.auto) expect(definition.cost, id).toBe(0)
    for (const effect of definition.effects) {
      if (effect.kind === 'damage') expect(DAMAGE_KINDS, id).toContain(effect.type)
      if (effect.kind === 'aura') expect(AURA_IDS, id).toContain(effect.aura)
      // What helps goes to the user or a friend, what harms goes to an enemy.
      if (effect.kind === 'aura' && !aura(effect.aura).harmful) expect(effect.self || definition.aim === 'ally', id).toBe(true)
      if (effect.kind === 'aura' && aura(effect.aura).harmful) expect(effect.self, id).toBeUndefined()
    }
  }
  for (const id of AURA_IDS) {
    const { duration, tick, name } = aura(id)
    expect(name.length, id).toBeGreaterThan(2)
    expect(duration, id).toBeGreaterThan(0)
    if (tick) expect(Boolean(tick.damage) !== Boolean(tick.heal), id).toBe(true)
  }
})
