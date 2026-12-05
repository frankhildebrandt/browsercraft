import { expect, test } from 'vitest'
import type { AbilityId } from '../src/game/combat/abilities'
import { species } from '../src/game/combat/bestiary'
import type { MobMove } from '../src/game/combat/bestiary'
import { movesIn, phaseAt, pickMove } from '../src/game/combat/mob-brain'
import type { MobSituation } from '../src/game/combat/mob-brain'
import { ThreatTable } from '../src/game/combat/threat'

test('a mob attacks whoever leads its threat table and does not spin between two close attackers', () => {
  const threat = new ThreatTable()
  expect(threat.target(undefined, 0)).toBeUndefined()
  threat.add('runa', 100)
  threat.add('tara', 40)
  expect(threat.size).toBe(2)
  expect(threat.ids).toEqual(['runa', 'tara'])
  expect(threat.target(undefined, 0)).toBe('runa')
  // Tara catches up but does not clearly lead yet.
  threat.add('tara', 65)
  expect(threat.of('tara')).toBe(105)
  expect(threat.target('runa', 0)).toBe('runa')
  threat.add('tara', 10)
  expect(threat.target('runa', 0)).toBe('tara')
  // Negative amounts never calm a mob down.
  threat.add('tara', -500)
  expect(threat.of('tara')).toBe(115)
})

test('a taunt forces the attention of a mob for a while and keeps the lead afterwards', () => {
  const threat = new ThreatTable()
  threat.add('weaver', 300)
  threat.add('guardian', 20)
  expect(threat.target('weaver', 0)).toBe('weaver')
  threat.taunt('guardian', 4)
  expect(threat.target('weaver', 1)).toBe('guardian')
  expect(threat.of('guardian')).toBe(301)
  threat.add('weaver', 200)
  expect(threat.target('guardian', 3.9)).toBe('guardian')
  expect(threat.target('guardian', 4)).toBe('weaver')
})

test('fighters who leave a fight are dropped, and nobody is left once it is cleared', () => {
  const threat = new ThreatTable()
  threat.add('a', 10)
  threat.add('b', 5)
  threat.taunt('b', 10)
  threat.drop('b')
  expect(threat.has('b')).toBe(false)
  expect(threat.target('b', 1)).toBe('a')
  threat.clear()
  expect(threat.size).toBe(0)
  expect(threat.target('a', 1)).toBeUndefined()
})

test('a boss moves through its phases as its health falls and never back', () => {
  const boar = species('elder-boar')
  expect(phaseAt(boar, 1, -1)).toBe(-1)
  expect(phaseAt(boar, .71, -1)).toBe(-1)
  expect(phaseAt(boar, .7, -1)).toBe(0)
  expect(phaseAt(boar, .9, 0)).toBe(0)
  expect(phaseAt(boar, .3, 0)).toBe(1)
  // A single huge hit skips straight to the last phase.
  expect(phaseAt(boar, .1, -1)).toBe(1)
  expect(phaseAt(species('dusk-wolf'), .05, -1)).toBe(-1)
  expect(movesIn(boar, -1)).toBe(boar.moves)
  expect(movesIn(boar, 0)).toBe(boar.phases![0].moves)
  expect(movesIn(boar, 1).map(move => move.ability)).toEqual(['boar-rush', 'ground-slam'])
  expect(movesIn(species('dusk-wolf'), -1).map(move => move.ability)).toEqual(['rend'])
})

const situation = (change: Partial<MobSituation> = {}): MobSituation => ({
  now: 100, fightStart: 90, phaseStart: 90, lastUse: new Map<AbilityId, number>(), distance: 2, health: 1, ...change,
})

test('a mob uses the first special whose conditions are met and falls back to its basic attack', () => {
  const moves: MobMove[] = [{ ability: 'boar-rush', first: 2, beyond: 5 }, { ability: 'rend', first: 3 }]
  expect(pickMove(moves, -1, situation({ distance: 8 }))?.ability).toBe('boar-rush')
  // Too close for a charge: the next special is used instead.
  expect(pickMove(moves, -1, situation({ distance: 2 }))?.ability).toBe('rend')
  // The first seconds of a fight belong to the basic attack.
  expect(pickMove(moves, -1, situation({ distance: 2, fightStart: 98 }))).toBeUndefined()
  // Beyond its reach a special is no use.
  expect(pickMove(moves, -1, situation({ distance: 20 }))).toBeUndefined()
  expect(pickMove([], -1, situation())).toBeUndefined()
})

test('specials wait out their cooldown, their own pace and the health they are meant for', () => {
  const used = (ability: AbilityId, at: number) => new Map<AbilityId, number>([[ability, at]])
  // Without its own pace a special comes back after the cooldown of its ability: 9 seconds for the rend.
  expect(pickMove([{ ability: 'rend' }], -1, situation({ lastUse: used('rend', 92) }))).toBeUndefined()
  expect(pickMove([{ ability: 'rend' }], -1, situation({ lastUse: used('rend', 91) }))?.ability).toBe('rend')
  expect(pickMove([{ ability: 'rend', every: 4 }], -1, situation({ lastUse: used('rend', 95) }))?.ability).toBe('rend')
  expect(pickMove([{ ability: 'shell-stance', below: .5 }], -1, situation({ health: .6 }))).toBeUndefined()
  expect(pickMove([{ ability: 'shell-stance', below: .5 }], -1, situation({ health: .5 }))?.ability).toBe('shell-stance')
  expect(pickMove([{ ability: 'claw', within: 3 }], -1, situation({ distance: 3.2 }))).toBeUndefined()
  // An area around the mob is only worth it while the target stands inside: the slam reaches 5.5 blocks.
  expect(pickMove([{ ability: 'ground-slam' }], -1, situation({ distance: 5 }))?.ability).toBe('ground-slam')
  expect(pickMove([{ ability: 'ground-slam' }], -1, situation({ distance: 6 }))).toBeUndefined()
})

test('in a phase the first use of a special counts from the start of the phase', () => {
  const moves: MobMove[] = [{ ability: 'quake', first: 2, every: 16 }]
  expect(pickMove(moves, 1, situation({ phaseStart: 99 }))).toBeUndefined()
  expect(pickMove(moves, 1, situation({ phaseStart: 98 }))?.ability).toBe('quake')
  // Before the first phase the start of the fight counts.
  expect(pickMove(moves, -1, situation({ phaseStart: 99 }))?.ability).toBe('quake')
})
