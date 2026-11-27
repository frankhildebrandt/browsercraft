import { expect, test } from 'vitest'
import { BLAST_REACH, MAX_BLAST_DAMAGE, blastDamage, blastImpact, blastImpulse } from '../src/game/tnt/blast-damage'
import { chainFuse, FUSE_SECONDS, fuseFlash } from '../src/game/tnt/fuse'

test('blast damage falls from its maximum at the centre to nothing at the reach and spares free builders', () => {
  expect(blastDamage(0, true)).toBe(MAX_BLAST_DAMAGE)
  expect(blastDamage(3.5, true)).toBeGreaterThan(0)
  expect(blastDamage(3.5, true)).toBeLessThan(MAX_BLAST_DAMAGE)
  expect(blastDamage(2, true)).toBeGreaterThan(blastDamage(4, true))
  expect(blastDamage(BLAST_REACH, true)).toBe(0)
  expect(blastDamage(20, true)).toBe(0)
  expect(blastDamage(0, false)).toBe(0)
})

test('the knockback pushes away from the blast and upwards, weaker with distance and none beyond the reach', () => {
  const near = blastImpulse([1, 0, 0])
  const far = blastImpulse([5, 0, 0])
  expect(near[0]).toBeGreaterThan(far[0])
  expect(far[0]).toBeGreaterThan(0)
  expect(near[1]).toBeGreaterThan(0)
  expect(blastImpulse([0, 0, -2])[2]).toBeLessThan(0)
  expect(blastImpulse([BLAST_REACH + 1, 0, 0])).toEqual([0, 0, 0])
  expect(blastImpulse([0, 0, 0]).every(Number.isFinite)).toBe(true)
})

test('a lit charge burns four seconds; one set off by a blast only 0.4 to 1.2 seconds', () => {
  expect(FUSE_SECONDS).toBe(4)
  const fuses = Array.from({ length: 40 }, (_, x) => chainFuse([x, 20, -x], 11))
  expect(Math.min(...fuses)).toBeGreaterThanOrEqual(.4)
  expect(Math.max(...fuses)).toBeLessThanOrEqual(1.2)
  expect(new Set(fuses).size).toBeGreaterThan(10)
  expect(chainFuse([3, 20, -3], 11)).toBe(fuses[3])
})

test('the charge flashes white every quarter second and faster just before it goes off', () => {
  const pulses = (from: number, to: number) => {
    let count = 0, lit = false
    for (let left = from; left > to; left -= .005) {
      const now = fuseFlash(left) > .5
      if (now && !lit) count++
      lit = now
    }
    return count
  }
  expect(pulses(2.88, 1.88)).toBe(4)
  expect(pulses(1, 0)).toBeGreaterThan(4)
  for (let left = 4; left > 0; left -= .01) expect(fuseFlash(left)).toBeGreaterThanOrEqual(0)
  expect(Math.max(...Array.from({ length: 400 }, (_, i) => fuseFlash(i / 100)))).toBeLessThanOrEqual(1)
})

test('a body beside the blast takes damage and a push away from it, a distant one neither', () => {
  const near = blastImpact([0, 20, 0], [2.5, 20, .5], true)
  expect(near.damage).toBeGreaterThan(20)
  expect(near.impulse![0]).toBeGreaterThan(0)
  expect(blastImpact([0, 20, 0], [2.5, 20, .5], false)).toEqual({ damage: 0, impulse: near.impulse })
  expect(blastImpact([0, 20, 0], [30.5, 20, .5], true)).toEqual({ damage: 0, impulse: undefined })
})
