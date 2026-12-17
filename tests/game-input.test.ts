import { afterEach, expect, test, vi } from 'vitest'
import { InputManager } from '../src/game/input'

afterEach(() => vi.unstubAllGlobals())

function gameInput() {
  const events = new EventTarget()
  const canvas = Object.assign(new EventTarget(), { focus() {} })
  vi.stubGlobal('window', events)
  vi.stubGlobal('document', Object.assign(new EventTarget(), { pointerLockElement: canvas }))
  const fly = vi.fn(() => true)
  const idle = () => {}
  const input = new InputManager(canvas as unknown as HTMLCanvasElement, {
    fly, look: idle, select: idle, inventory: idle, harbor: idle, metro: idle, glide: idle, torch: idle,
    creative: idle, view: idle, blur: idle, debug: idle, photo: idle, releasedMine: idle, target: idle,
    combatBar: idle, classes: idle,
  })
  let now = 0
  const press = (code: string, ctrlKey = false) => {
    const down = Object.assign(new Event('keydown'), { code, ctrlKey })
    now += 100
    Object.defineProperty(down, 'timeStamp', { value: now })
    events.dispatchEvent(down)
    events.dispatchEvent(Object.assign(new Event('keyup'), { code }))
  }
  return { input, canvas, press, fly }
}

test('between simulation ticks a drag shortcut preserves one strike and the placement modifier', () => {
  const { input, press } = gameInput()
  input.activate('drag')
  press('KeyJ')
  press('KeyK', true)
  expect(input.actions()).toEqual({ mine: true, strike: true, held: false, place: true, interact: true, force: true })
  expect(input.actions()).toEqual({ mine: false, strike: false, held: false, place: false, interact: false, force: false })
})

test('mode changes cancel held buttons and two space taps toggle flight without a second jump', () => {
  const { input, canvas, press, fly } = gameInput()
  input.activate('lock')
  canvas.dispatchEvent(Object.assign(new Event('mousedown'), { button: 0 }))
  expect(input.actions().strike).toBe(true)
  expect(input.actions().held).toBe(true)
  input.activate('drag')
  expect(input.miningHeld).toBe(false)
  press('Space')
  expect(input.movement().jump).toBe(true)
  press('Space')
  expect(input.movement().jump).toBe(false)
  expect(fly).toHaveBeenCalledOnce()
})
