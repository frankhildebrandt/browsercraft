import { expect, test } from 'vitest'
import { OffshoreHealth } from '../src/game/offshore'
import { PlayerCharacter } from '../src/game/player-character'
import { Session } from '../src/game/session'
import {
  EXHAUSTED, HUNGRY, MAX_SATIATION, STARVATION_FLOOR, Satiation, recoveryShare, validSatiation,
} from '../src/game/food/satiation'

const minutes = (count: number) => count * 60

test('a full stomach lasts about forty minutes of calm play and exertion doubles the drain', () => {
  const calm = new Satiation()
  calm.advance(minutes(20), false)
  expect(calm.value).toBeCloseTo(50)
  calm.advance(minutes(20), false)
  expect(calm.value).toBe(0)

  const busy = new Satiation()
  busy.advance(minutes(10), true)
  expect(busy.value).toBeCloseTo(50)
  busy.advance(minutes(60), true)
  expect(busy.value).toBe(0)
})

test('the drain reports a change only when the shown whole percent changes', () => {
  const satiation = new Satiation()
  expect(satiation.advance(.05, false)).toBe(false)
  expect(satiation.advance(20, false)).toBe(false)
  expect(satiation.advance(5, false)).toBe(true)
  expect(satiation.advance(.05, false)).toBe(false)
})

test('eating fills the bar up to its maximum and a nearly full bar refuses food', () => {
  const satiation = new Satiation(60)
  expect(satiation.sated).toBe(false)
  satiation.eat(30)
  expect(satiation.value).toBe(90)
  satiation.eat(30)
  expect(satiation.value).toBe(MAX_SATIATION)
  expect(satiation.sated).toBe(true)
  expect(new Satiation(97.9).sated).toBe(false)
  expect(new Satiation(98).sated).toBe(true)
})

test('health regenerates normally when fed and slows down linearly below the hunger threshold', () => {
  expect(recoveryShare(MAX_SATIATION)).toBe(1)
  expect(recoveryShare(HUNGRY)).toBe(1)
  expect(recoveryShare(HUNGRY / 2)).toBeCloseTo(.5)
  expect(recoveryShare(0)).toBe(0)

  const health = new OffshoreHealth({ health: 50, exposure: 0 })
  health.advance(1, false, false, false, recoveryShare(HUNGRY / 2))
  expect(health.health).toBeCloseTo(59)
})

test('starvation costs one health point every four seconds but never kills', () => {
  const satiation = new Satiation(0)
  expect(satiation.starvation(3.9)).toBe(0)
  expect(satiation.starvation(.1)).toBe(1)
  expect(satiation.starvation(8)).toBe(2)

  const health = new OffshoreHealth({ health: STARVATION_FLOOR + 1.5, exposure: 0 })
  expect(health.starve(1)).toBe(true)
  expect(health.health).toBe(STARVATION_FLOOR + .5)
  expect(health.starve(3)).toBe(true)
  expect(health.health).toBe(STARVATION_FLOOR)
  expect(health.starve(1)).toBe(false)
  expect(health.health).toBe(STARVATION_FLOOR)

  const burned = new OffshoreHealth({ health: 12, exposure: 0 })
  expect(burned.starve(1)).toBe(false)
  expect(burned.health).toBe(12)
})

test('a fed character does not starve and a meal resets the starvation timer', () => {
  const satiation = new Satiation(0)
  satiation.starvation(3)
  satiation.eat(5)
  expect(satiation.starvation(3)).toBe(0)
  satiation.value = 0
  expect(satiation.starvation(3)).toBe(0)
})

test('sprinting needs a minimum of satiation', () => {
  expect(new Satiation(EXHAUSTED).canSprint).toBe(true)
  expect(new Satiation(EXHAUSTED - .1).canSprint).toBe(false)
})

test('survival sessions get hungry and starve down to the floor while free building never does', () => {
  const survival = new Session('survival', 'Küste', 'seed', 'collect')
  const free = new Session('free', 'Küste', 'seed', 'free')
  for (const session of [survival, free]) {
    session.player.pose.position = [0, 200, 0]
    session.character.satiation.value = .01
    session.offshore.health = 30
  }
  survival.stepHazards(.5)
  free.stepHazards(.5)
  expect(survival.character.satiation.value).toBe(0)
  expect(free.character.satiation.value).toBe(.01)
  expect(survival.offshore.health).toBe(30)
  for (let second = 0; second < 80; second++) survival.stepHazards(1)
  expect(survival.offshore.health).toBe(STARVATION_FLOOR)
  expect(free.offshore.health).toBe(30)
})

test('character progress carries satiation and older saves without it start full', () => {
  const character = new PlayerCharacter(undefined, undefined, 42)
  expect(character.snapshot().satiation).toBe(42)
  character.restore({ inventory: [], offshore: { health: 100, exposure: 0 } })
  expect(character.satiation.value).toBe(MAX_SATIATION)
  expect(validSatiation(0)).toBe(true)
  expect(validSatiation(MAX_SATIATION)).toBe(true)
  expect(validSatiation(-1)).toBe(false)
  expect(validSatiation(101)).toBe(false)
  expect(validSatiation(Number.NaN)).toBe(false)
  expect(validSatiation('50')).toBe(false)
})
