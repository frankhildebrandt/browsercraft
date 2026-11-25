import { expect, test } from 'vitest'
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

test('channel volumes affect playing sounds independently and menu sounds survive the world fade', () => {
  const compressor = Object.assign(new Gain(), { threshold: { value: 0 }, ratio: { value: 0 },
    attack: { value: 0 }, release: { value: 0 } })
  const context = { createGain: () => new Gain(), createDynamicsCompressor: () => compressor, destination: new Gain(), currentTime: 0 }
  const settings = { volume: .8, muted: false, audioLevels: { music: .35, ambient: 1, movement: 1, actions: 1, ui: 1 } }
  const mixer = new AudioMixer(context as unknown as AudioContext, settings)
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
