import { expect, test } from 'vitest'
import { IceChimes } from '../src/game/sound/ice-chimes'

/** Minimal Web Audio stand-in that records the oscillators a ping starts. */
function fakeContext() {
  const started: number[] = []
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} })
  const node = () => ({ connect: (target: unknown) => target, disconnect() {} })
  const context = {
    currentTime: 0,
    createGain: () => ({ ...node(), gain: param() }),
    createStereoPanner: () => ({ ...node(), pan: param() }),
    createOscillator: () => ({ ...node(), type: 'sine', frequency: param(), onended: null,
      start: (at: number) => started.push(at), stop() {} }),
  }
  return { context: context as unknown as AudioContext, started }
}

test('diamond dust tinkles more often the denser it glitters, and stays silent without it', () => {
  const pings = (strength: number) => {
    const { context, started } = fakeContext()
    const chimes = new IceChimes(context, {} as AudioNode, () => .37)
    for (let frame = 0; frame < 600; frame++) {
      (context as { currentTime: number }).currentTime = frame / 60
      chimes.play(strength)
    }
    return started.length
  }
  expect(pings(0)).toBe(0)
  expect(pings(1)).toBeGreaterThan(pings(.3))
  expect(pings(.3)).toBeGreaterThan(0)
})
