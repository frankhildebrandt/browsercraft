import { generator } from 'slop3.js/audio/signal'
import { expect, test, vi } from 'vitest'
import type { CaveSpace } from '../src/game/sound/cave/cave-sense'
import { BEATS, composePhrase, CYCLE, inventMotif } from '../src/game/sound/score/compose'
import { Dwell } from '../src/game/sound/score/dwell'
import { moodNames, moodOf, moods } from '../src/game/sound/score/moods'
import { UndergroundScore } from '../src/game/sound/score/underground-score'

const quiet: CaveSpace = { water: 0, fall: 0, lava: 0, crystal: 0, ice: 0, depth: .3, size: .5, mountain: false }

test('the place decides the mood', () => {
  expect(moodOf(quiet)).toBe('stone')
  expect(moodOf({ ...quiet, mountain: true, size: .8 })).toBe('hall')
  expect(moodOf({ ...quiet, fall: .6 })).toBe('grotto')
  expect(moodOf({ ...quiet, crystal: .8, water: .6 })).toBe('crystal')
  expect(moodOf({ ...quiet, crystal: .5, water: .6 })).toBe('grotto')
  expect(moodOf({ ...quiet, lava: .5, crystal: .8 })).toBe('abyss')
})

test.each(moodNames)('%s stays in its scale and within its phrase', name => {
  const mood = moods[name], random = generator(5), motif = inventMotif(random), length = BEATS * mood.beat
  const allowed = new Set(mood.scale.map(step => (mood.tonic + step) % 12))
  for (let phrase = 0; phrase < CYCLE; phrase++) for (const note of composePhrase(mood, phrase, motif, random)) {
    const key = 69 + 12 * Math.log2(note.frequency / 440)
    expect(Math.abs(key - Math.round(key))).toBeLessThan(1e-6)
    expect(allowed).toContain(Math.round(key) % 12)
    expect(note.at).toBeGreaterThanOrEqual(0)
    expect(note.at).toBeLessThan(length)
    expect(note.frequency).toBeGreaterThan(30)
    expect(note.frequency).toBeLessThan(6_000)
  }
})

test('the melody states its motif, rests in the third phrase and returns', () => {
  const random = generator(9), motif = inventMotif(random)
  const melody = [0, 1, 2, 3].map(phrase => composePhrase(moods.hall, phrase, motif, random).filter(({ instrument }) => instrument === 'horn').length)
  expect(melody).toEqual([motif.notes.length, motif.notes.length, 0, motif.notes.length])
})

test('a state changes only after its cause has lasted', () => {
  const dwell = new Dwell(5, 4)
  expect(dwell.update(true, 0)).toBe(false)
  expect(dwell.update(false, 3)).toBe(false)
  expect(dwell.update(true, 4)).toBe(false)
  expect(dwell.update(true, 8)).toBe(false)
  expect(dwell.update(true, 9)).toBe(true)
  expect(dwell.active).toBe(true)
  expect(dwell.update(false, 10)).toBe(false)
  expect(dwell.update(false, 14)).toBe(true)
})

function fakeContext() {
  const param = () => ({ value: 0, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() })
  const node = () => { const self = { gain: param(), frequency: param(), detune: param(), pan: param(), connect: (to: unknown) => to, disconnect: vi.fn(), start: vi.fn(), stop: vi.fn() }; return self }
  const createOscillator = vi.fn(node)
  return { currentTime: 0, sampleRate: 8_000, createOscillator, createGain: node, createBiquadFilter: node, createStereoPanner: node, createConvolver: node,
    createBuffer: (_: number, length: number) => ({ getChannelData: () => new Float32Array(length) }) }
}

test('the score takes over a few seconds after entering, writes phrase by phrase and hands back outside', () => {
  const context = fakeContext(), crossfade = vi.fn()
  const score = new UndergroundScore(context as unknown as AudioContext, {} as AudioNode, crossfade, generator(3))
  const listen = (seconds: number, space?: CaveSpace) => {
    for (const end = context.currentTime + seconds; context.currentTime < end; context.currentTime += .12) score.sync(space)
  }
  listen(4, quiet)
  expect(crossfade).not.toHaveBeenCalled()
  expect(context.createOscillator).not.toHaveBeenCalled()
  listen(2, quiet)
  expect(crossfade.mock.calls).toEqual([[true]])
  const first = context.createOscillator.mock.calls.length
  expect(first).toBeGreaterThan(0)
  listen(5, quiet)
  expect(context.createOscillator.mock.calls.length).toBe(first)
  listen(9, quiet)
  expect(context.createOscillator.mock.calls.length).toBeGreaterThan(first)
  listen(5)
  expect(crossfade.mock.calls).toEqual([[true], [false]])
})
