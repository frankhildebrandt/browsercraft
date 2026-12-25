import { expect, test, vi } from 'vitest'
import { AudioMixer } from '../src/game/sound/audio-mixer'

class Gain {
  parent?: Gain
  gain = {
    value: 1,
    setTargetAtTime: (value: number) => { this.gain.value = value },
  }

  connect(output: Gain) { this.parent = output; return output }

  get effectiveGain(): number { return this.gain.value * (this.parent?.effectiveGain ?? 1) }
}

function setup() {
  const compressor = Object.assign(new Gain(), { threshold: { value: 0 }, ratio: { value: 0 },
    attack: { value: 0 }, release: { value: 0 } })
  const context = { createGain: () => new Gain(), createDynamicsCompressor: () => compressor, destination: new Gain(), currentTime: 0 }
  const settings = { volume: .8, muted: false, audioLevels: { music: .35, ambient: 1, movement: 1, actions: 1, ui: 1 } }
  const mixer = new AudioMixer(context as unknown as AudioContext, settings)
  return { mixer, settings, context }
}

test('channel volumes affect playing sounds independently and menu sounds survive the world fade', () => {
  const { mixer, settings } = setup()
  const ambient = mixer.output('ambient', true) as unknown as Gain
  const movement = mixer.output('movement', true) as unknown as Gain
  const action = mixer.output('actions', true) as unknown as Gain
  const craft = mixer.output('actions', false) as unknown as Gain
  const award = mixer.output('ui', false) as unknown as Gain
  const music = mixer.output('music', true) as unknown as Gain
  mixer.playWorld(true)
  mixer.configure({ ...settings, audioLevels: { ...settings.audioLevels, ambient: 0, movement: .25, actions: .5 } })
  expect(ambient.effectiveGain).toBe(0)
  expect(movement.effectiveGain).toBeCloseTo(.15)
  expect(action.effectiveGain).toBeCloseTo(.3)
  expect(music.effectiveGain).toBeCloseTo(.21)
  mixer.playWorld(false)
  expect(action.effectiveGain).toBe(0)
  expect(movement.effectiveGain).toBe(0)
  expect(music.effectiveGain).toBe(0)
  expect(craft.effectiveGain).toBeCloseTo(.3)
  expect(award.effectiveGain).toBeCloseTo(.6)
  mixer.configure({ ...settings, muted: true })
  expect(award.effectiveGain).toBe(0)
})

test('important cues extend the music dip independently of pause and volume settings', () => {
  const { mixer, settings, context } = setup()
  const score = mixer.soundtrack
  const cancel = vi.fn(), target = vi.fn()
  Object.assign(score, { context, gain: { value: 1, cancelScheduledValues: cancel, setTargetAtTime: target } })
  mixer.playWorld(true)
  mixer.duckMusic()
  context.currentTime = .3
  mixer.duckMusic()
  expect(cancel.mock.calls).toEqual([[0], [.3]])
  expect(target.mock.calls).toHaveLength(4)
  const [dip, release] = target.mock.calls.slice(-2)
  expect(dip[0]).toBeLessThan(1)
  expect(dip[1]).toBe(context.currentTime)
  expect(release[0]).toBe(1)
  expect(release[1]).toBeGreaterThan(dip[1])
  mixer.configure({ ...settings, audioLevels: { ...settings.audioLevels, music: .2 } })
  const music = score as unknown as Gain
  expect(music.effectiveGain).toBeCloseTo(.12)
  mixer.playWorld(false)
  expect(music.effectiveGain).toBe(0)
})

test('below ground the score of the caves replaces the music of the island, and both share the music slider', () => {
  const { mixer } = setup()
  mixer.playWorld(true)
  const island = mixer.islandMusic as unknown as Gain, caves = mixer.caveMusic as unknown as Gain
  expect([island.effectiveGain, caves.effectiveGain]).toEqual([expect.closeTo(.21), 0])
  Object.assign(mixer.islandMusic, { context: { currentTime: 0 } })
  mixer.goUnderground(true)
  expect([island.effectiveGain, caves.effectiveGain]).toEqual([0, expect.closeTo(.21)])
  mixer.goUnderground(false)
  expect([island.effectiveGain, caves.effectiveGain]).toEqual([expect.closeTo(.21), 0])
})
