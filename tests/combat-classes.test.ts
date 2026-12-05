import { expect, test } from 'vitest'
import { ability, isAbilityId } from '../src/game/combat/abilities'
import { ABILITY_SLOTS, CLASS_IDS, attributeNames, classAbilities, classAttributes, classInfo, classStats, classes, isClassId } from '../src/game/combat/classes'
import { MAX_LEVEL, SAVED_CLASSES, gainXp, newProgress, validCombatProgress, xpToNext } from '../src/game/combat/progress'
import { PlayerCharacter } from '../src/game/player-character'

test('the classes a save may hold are exactly the classes a player can choose', () => {
  expect(SAVED_CLASSES).toEqual([...CLASS_IDS])
  expect(Object.keys(classes).sort()).toEqual([...CLASS_IDS, 'wanderer'].sort())
  expect(isClassId('weaver')).toBe(true)
  expect(isClassId('wizard')).toBe(false)
  expect(isClassId('toString')).toBe(false)
})

test('every class brings six abilities: a free repeating attack first, the others unlocked level by level', () => {
  for (const id of CLASS_IDS) {
    const { abilities, resource, name, role, text, color } = classInfo(id)
    expect(name.length, id).toBeGreaterThan(3)
    expect(role.length, id).toBeGreaterThan(8)
    expect(text.length, id).toBeGreaterThan(30)
    expect(color, id).toMatch(/^#[0-9a-f]{6}$/)
    expect(abilities, id).toHaveLength(ABILITY_SLOTS)
    expect(abilities.map(({ level }) => level), id).toEqual([1, 1, 2, 3, 5, 7])
    expect(new Set(abilities.map(entry => entry.ability)).size, id).toBe(ABILITY_SLOTS)
    for (const entry of abilities) expect(isAbilityId(entry.ability), entry.ability).toBe(true)
    const [basic, ...others] = abilities.map(entry => ability(entry.ability))
    expect(basic, id).toMatchObject({ auto: true, cost: 0, aim: 'enemy' })
    expect(others.every(definition => !definition.auto), id).toBe(true)
    for (const definition of others) expect(definition.text.length, definition.name).toBeGreaterThan(10)
    // Everything that costs something can be paid from a full pool.
    expect(resource, id).toBeDefined()
    for (const definition of [basic, ...others]) expect(definition.cost, definition.name).toBeLessThanOrEqual(resource!.max)
    expect(resource!.start, id).toBeLessThanOrEqual(resource!.max)
  }
  expect(classInfo('wanderer').abilities).toEqual([{ ability: 'punch', level: 1 }])
  expect(classInfo('wanderer').resource).toBeUndefined()
})

test('the classes differ in how they reach a target and in the kinds of damage they deal', () => {
  const kindsOf = (id: typeof CLASS_IDS[number]) => new Set(classInfo(id).abilities.flatMap(entry =>
    ability(entry.ability).effects.flatMap(effect => effect.kind === 'damage' ? [effect.type] : [])))
  expect([...kindsOf('guardian')].sort()).toEqual(['blade', 'blunt'])
  expect([...kindsOf('tracker')]).toEqual(['pierce'])
  expect([...kindsOf('weaver')].sort()).toEqual(['fire', 'frost', 'ley', 'storm'])
  expect([...kindsOf('keeper')]).toEqual(['venom'])
  const deliveries = (id: typeof CLASS_IDS[number]) => new Set(classInfo(id).abilities.map(entry => ability(entry.ability).delivery))
  expect([...deliveries('guardian')]).toEqual(['melee'])
  expect([...deliveries('tracker')]).toEqual(['ranged'])
  expect([...deliveries('weaver')]).toEqual(['spell'])
  expect([...deliveries('keeper')]).toEqual(['spell'])
  // The guardian strikes from close up, the others from a distance.
  expect(ability('slash').range).toBeLessThan(5)
  for (const basic of ['arrow', 'ley-spark', 'thorn-toss'] as const) expect(ability(basic).range).toBeGreaterThan(20)
  // Only the keeper heals others.
  const heals = CLASS_IDS.filter(id => classInfo(id).abilities.some(entry => ability(entry.ability).aim === 'ally'))
  expect(heals).toEqual(['keeper'])
})

test('attributes grow with the level and shape what a class brings into a fight', () => {
  expect(Object.keys(attributeNames)).toEqual(['might', 'finesse', 'insight', 'vigor'])
  expect(classAttributes('guardian', 1)).toEqual({ might: 12, finesse: 6, insight: 3, vigor: 13 })
  expect(classAttributes('guardian', 6)).toEqual({ might: 23, finesse: 10, insight: 5, vigor: 25 })
  const guardian = classStats('guardian', 1), weaver = classStats('weaver', 1), tracker = classStats('tracker', 1)
  expect(guardian.maxHealth).toBe(210)
  expect(guardian.maxHealth).toBeGreaterThan(tracker.maxHealth)
  expect(tracker.maxHealth).toBeGreaterThan(weaver.maxHealth)
  expect(guardian.armor).toBeGreaterThan(tracker.armor)
  expect(tracker.armor).toBeGreaterThan(weaver.armor)
  expect(weaver.power.spell).toBeGreaterThan(weaver.power.melee)
  expect(tracker.power.ranged).toBeGreaterThan(tracker.power.spell)
  expect(guardian.power.melee).toBeGreaterThan(guardian.power.ranged)
  expect(tracker.crit).toBeGreaterThan(guardian.crit)
  for (const id of [...CLASS_IDS, 'wanderer'] as const) {
    const low = classStats(id, 1), high = classStats(id, MAX_LEVEL)
    expect(high.maxHealth, id).toBeGreaterThan(low.maxHealth)
    expect(high.armor, id).toBeGreaterThan(low.armor)
    expect(high.crit, id).toBeLessThanOrEqual(.4)
    expect(high.level, id).toBe(MAX_LEVEL)
  }
  // Without a class a character is clearly weaker than with one.
  expect(classStats('wanderer', 5).power.melee).toBeLessThan(classStats('guardian', 5).power.melee / 2)
})

test('a character learns the abilities of its class as it rises in level', () => {
  const learnt = (level: number) => classAbilities('weaver', level).filter(entry => entry.learnt).map(entry => entry.ability)
  expect(learnt(1)).toEqual(['ley-spark', 'ember-lance'])
  expect(learnt(2)).toEqual(['ley-spark', 'ember-lance', 'frost-bind'])
  expect(learnt(4)).toHaveLength(4)
  expect(learnt(6)).toHaveLength(5)
  expect(learnt(7)).toHaveLength(6)
  expect(classAbilities('weaver', 1)[5]).toEqual({ ability: 'ley-ward', level: 7, learnt: false })
})

test('experience pays for levels, carries over and stops at the highest level', () => {
  expect(newProgress()).toEqual({ level: 1, xp: 0 })
  expect(xpToNext(1)).toBe(100)
  expect(xpToNext(2)).toBe(180)
  for (let level = 1; level < MAX_LEVEL; level++) expect(xpToNext(level + 1)).toBeGreaterThan(xpToNext(level))
  expect(gainXp({ level: 1, xp: 90 }, 9)).toEqual({ level: 1, xp: 99 })
  expect(gainXp({ level: 1, xp: 90 }, 10)).toEqual({ level: 2, xp: 0 })
  expect(gainXp({ class: 'tracker', level: 1, xp: 0 }, 100 + 180 + 25)).toEqual({ class: 'tracker', level: 3, xp: 25 })
  expect(gainXp({ level: 3, xp: 10 }, -50)).toEqual({ level: 3, xp: 10 })
  expect(gainXp({ level: 3, xp: 10 }, 2.6)).toEqual({ level: 3, xp: 13 })
  expect(gainXp({ level: MAX_LEVEL - 1, xp: 0 }, 1e9)).toEqual({ level: MAX_LEVEL, xp: 0 })
  expect(gainXp({ level: MAX_LEVEL, xp: 0 }, 500)).toEqual({ level: MAX_LEVEL, xp: 0 })
})

test('saved progress is only accepted when class, level and experience fit together', () => {
  expect(validCombatProgress({ level: 1, xp: 0 })).toBe(true)
  expect(validCombatProgress({ class: 'keeper', level: 4, xp: xpToNext(4) - 1 })).toBe(true)
  for (const broken of [null, [], 'x', { level: 0, xp: 0 }, { level: MAX_LEVEL + 1, xp: 0 }, { level: 2.5, xp: 0 }, { level: 2, xp: -1 },
    { level: 2, xp: xpToNext(2) }, { level: 2, xp: 1.5 }, { class: 'wanderer', level: 1, xp: 0 }, { class: 7, level: 1, xp: 0 }, { xp: 0 }]) {
    expect(validCombatProgress(broken), JSON.stringify(broken)).toBe(false)
  }
})

test('a character saves its class and level only once it has some, and restores them', () => {
  const character = new PlayerCharacter()
  expect(character.combat).toEqual({ level: 1, xp: 0 })
  expect(character.snapshot().combat).toBeUndefined()
  character.combat = { class: 'guardian', level: 3, xp: 40 }
  const saved = character.snapshot()
  expect(saved.combat).toEqual({ class: 'guardian', level: 3, xp: 40 })
  const other = new PlayerCharacter()
  other.restore(saved)
  expect(other.combat).toEqual({ class: 'guardian', level: 3, xp: 40 })
  other.restore({ inventory: saved.inventory, offshore: saved.offshore })
  expect(other.combat).toEqual({ level: 1, xp: 0 })
})
