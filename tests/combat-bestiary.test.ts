import { expect, test } from 'vitest'
import { ability, isAbilityId } from '../src/game/combat/abilities'
import type { AbilityDefinition } from '../src/game/combat/abilities'
import { MOB_KINDS, isMobKind, mobBodies, mobBody, mobRanks, mobSizes, mobStats, mobXp, species } from '../src/game/combat/bestiary'
import type { MobMove } from '../src/game/combat/bestiary'
import { DAMAGE_KINDS } from '../src/game/combat/damage'
import { fauna, habitatOf, islandFauna } from '../src/game/combat/fauna'
import { noticeRange } from '../src/game/combat/mob-brain'
import { itemInfo } from '../src/items/catalog'
import { biomes } from '../src/world/biomes'
import type { IslandBiome } from '../src/world/biomes'

test('every species is complete: body, strength, abilities, behaviour and loot fit together', () => {
  expect(MOB_KINDS.length).toBeGreaterThanOrEqual(19)
  for (const kind of MOB_KINDS) {
    const mob = species(kind)
    expect(mob.name.length, kind).toBeGreaterThan(3)
    expect(mob.plural.length, kind).toBeGreaterThan(3)
    expect(mob.lore.length, kind).toBeGreaterThan(20)
    expect(Object.keys(mobBodies), kind).toContain(mob.family)
    expect(Object.keys(mobSizes), kind).toContain(mob.size)
    const [low, high] = mob.levels
    expect(low, kind).toBeGreaterThanOrEqual(1)
    expect(high, kind).toBeGreaterThanOrEqual(low)
    expect(mob.health, kind).toBeGreaterThan(0)
    expect(mob.power, kind).toBeGreaterThan(0)
    expect(mob.speed, kind).toBeGreaterThan(2)
    expect(mob.pack[0], kind).toBeGreaterThanOrEqual(1)
    expect(mob.pack[1], kind).toBeGreaterThanOrEqual(mob.pack[0])
    expect(mob.respawn, kind).toBeGreaterThan(20)
    expect(mob.behaviour.leash, kind).toBeGreaterThan(mob.behaviour.roam)
    if (mob.behaviour.temper === 'hostile') expect(mob.behaviour.sight, kind).toBeGreaterThan(0)
    for (const resisted of Object.keys(mob.resist ?? {})) expect(DAMAGE_KINDS, kind).toContain(resisted)

    const basic: AbilityDefinition = ability(mob.attack)
    expect(basic.aim, kind).toBe('enemy')
    expect(basic.radius, kind).toBeUndefined()
    const moves: MobMove[] = [...mob.moves, ...(mob.phases ?? []).flatMap(phase => phase.moves)]
    for (const move of moves) {
      expect(isAbilityId(move.ability), `${kind}: ${move.ability}`).toBe(true)
      for (const effect of ability(move.ability).effects) {
        if (effect.kind === 'summon') expect(isMobKind(effect.mob), `${kind}: ${effect.mob}`).toBe(true)
      }
    }
    // A ranged mob needs an attack that reaches across the distance it keeps.
    if (mob.behaviour.keep) expect(Math.max(basic.range, ...mob.moves.map(move => ability(move.ability).range)), kind).toBeGreaterThan(mob.behaviour.keep)

    expect(mob.loot.taler[1], kind).toBeGreaterThanOrEqual(mob.loot.taler[0])
    for (const drop of mob.loot.drops ?? []) {
      expect(itemInfo(drop.item), `${kind}: ${drop.item}`).toBeDefined()
      expect(drop.chance, kind).toBeGreaterThan(0)
      expect(drop.chance, kind).toBeLessThanOrEqual(1)
      expect(drop.count[1], kind).toBeGreaterThanOrEqual(drop.count[0])
    }
  }
})

test('boss fights are staged: phases begin at falling health, are announced and end in a time limit', () => {
  const bosses = MOB_KINDS.filter(kind => species(kind).rank === 'boss')
  expect(bosses.length).toBeGreaterThanOrEqual(5)
  for (const kind of bosses) {
    const boss = species(kind)
    expect(['huge', 'colossal'], kind).toContain(boss.size)
    expect(boss.pack, kind).toEqual([1, 1])
    expect(boss.unshakable, kind).toBe(true)
    expect(boss.berserk, kind).toBeGreaterThan(120)
    expect(boss.phases?.length, kind).toBeGreaterThanOrEqual(2)
    const thresholds = boss.phases!.map(phase => phase.below)
    expect(thresholds, kind).toEqual([...thresholds].sort((a, b) => b - a))
    expect(thresholds[0], kind).toBeLessThan(1)
    for (const phase of boss.phases!) {
      expect(phase.say?.length, kind).toBeGreaterThan(10)
      expect(phase.moves.length, kind).toBeGreaterThan(0)
    }
    // Every boss announces at least one area on the ground that players can step out of.
    const moves = [...boss.moves, ...boss.phases!.flatMap(phase => phase.moves)].map(move => ability(move.ability))
    expect(moves.some(move => move.radius && move.cast >= 1.5), kind).toBe(true)
  }
  // Small mobs keep their fights simple.
  for (const kind of MOB_KINDS.filter(kind => species(kind).rank === 'normal')) expect(species(kind).phases, kind).toBeUndefined()
})

test('mobs come in every size, and the size scales the body they are hit at', () => {
  const sizes = new Set(MOB_KINDS.map(kind => species(kind).size))
  expect([...sizes].sort()).toEqual(Object.keys(mobSizes).sort())
  expect(new Set(MOB_KINDS.map(kind => species(kind).family)).size).toBe(4)
  expect(mobBody('mossling')).toEqual({ radius: .225, height: .4 })
  expect(mobBody('dusk-wolf')).toEqual(mobBodies.beast)
  expect(mobBody('summit-colossus').height).toBeCloseTo(6.46)
  expect(mobBody('summit-colossus').radius).toBeGreaterThan(mobBody('moor-troll').radius)
})

test('level and rank make a mob stronger, and what it shrugs off stays with its species', () => {
  const wolf = mobStats('dusk-wolf', 3), old = mobStats('dusk-wolf', 6)
  expect(wolf.maxHealth).toBe(Math.round(74 * 1.4))
  expect(old.maxHealth).toBeGreaterThan(wolf.maxHealth)
  expect(old.power.melee).toBeGreaterThan(wolf.power.melee)
  expect(old.armor).toBeGreaterThan(wolf.armor)
  expect(wolf.power.melee).toBe(wolf.power.spell)
  expect(mobStats('thorn-beetle', 2).resist).toEqual({ blade: .35, pierce: .35, blunt: -.3 })
  expect(mobStats('mossling', 1).resist).toEqual({})
  // An elite of the same level outlasts several ordinary mobs, a boss a whole group.
  expect(mobStats('moor-troll', 5).maxHealth).toBeGreaterThan(mobStats('dusk-wolf', 5).maxHealth * 3)
  expect(mobStats('elder-boar', 8).maxHealth).toBeGreaterThan(mobStats('moor-troll', 8).maxHealth * 8)
})

test('experience rewards mobs of the own level and fades for mobs far below it', () => {
  expect(mobXp('normal', 3, 3)).toBe(39)
  expect(mobXp('normal', 3, 4)).toBe(39)
  expect(mobXp('normal', 3, 6)).toBeLessThan(mobXp('normal', 3, 4))
  expect(mobXp('normal', 1, 15)).toBe(Math.round(25 * .1))
  expect(mobXp('normal', 6, 3)).toBeGreaterThan(mobXp('normal', 6, 6))
  expect(mobXp('normal', 15, 1)).toBe(Math.round((18 + 7 * 15) * 1.4))
  expect(mobXp('elite', 5, 5)).toBe(mobXp('normal', 5, 5) * mobRanks.elite.xp)
  expect(mobXp('boss', 8, 8)).toBeGreaterThan(mobXp('elite', 8, 8) * 4)
})

test('hostile mobs notice weaker characters from farther away and barely look at stronger ones', () => {
  expect(noticeRange(11, 5, 5)).toBe(11)
  expect(noticeRange(11, 8, 5)).toBeCloseTo(14.3)
  expect(noticeRange(11, 5, 8)).toBeCloseTo(7.7)
  expect(noticeRange(11, 15, 1)).toBeCloseTo(16.5)
  expect(noticeRange(11, 1, 15)).toBeCloseTo(4.4)
})

test('every habitat has peaceful wildlife for the surroundings of the dock, an elite and a boss', () => {
  for (const [habitat, { common, elite, boss }] of Object.entries(fauna)) {
    expect(common.length, habitat).toBeGreaterThanOrEqual(3)
    expect(new Set(common).size, habitat).toBe(common.length)
    expect(common.filter(kind => species(kind).behaviour.temper !== 'hostile').length, habitat).toBeGreaterThanOrEqual(2)
    expect(common.some(kind => species(kind).behaviour.temper !== 'passive'), habitat).toBe(true)
    for (const kind of common) expect(species(kind).rank, `${habitat}: ${kind}`).toBe('normal')
    expect(species(elite).rank, habitat).toBe('elite')
    expect(species(boss).rank, habitat).toBe('boss')
    expect(species(boss).levels[0], habitat).toBeGreaterThan(species(elite).levels[0])
  }
  // Every species lives somewhere, either in a camp or at the side of a boss.
  const settled = new Set(Object.values(fauna).flatMap(({ common, elite, boss }) => [...common, elite, boss]))
  expect(MOB_KINDS.filter(kind => !settled.has(kind))).toEqual([])
})

test('every biome of the game has a habitat', () => {
  const all: IslandBiome[] = ['temperate', ...Object.keys(biomes) as IslandBiome[]]
  expect(all.length).toBeGreaterThan(40)
  for (const biome of all) expect(Object.keys(fauna), biome).toContain(habitatOf(biome))
  // The landscapes differ: no habitat is left without a biome.
  expect(new Set(all.map(habitatOf)).size).toBe(Object.keys(fauna).length)
  expect(habitatOf('vulkan')).toBe('ember')
  expect(habitatOf('winterlande')).toBe('frost')
  expect(islandFauna('suedsee').boss).toBe('reef-queen')
  expect(islandFauna('temperate').common).toContain('mossling')
})
