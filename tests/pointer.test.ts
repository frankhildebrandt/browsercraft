import { afterEach, expect, test, vi } from 'vitest'
import { Pointer } from '../src/game/pointer'

function fixture() {
  const keyboard = { lock: vi.fn().mockResolvedValue(undefined), unlock: vi.fn() }
  const child = { lock: vi.fn(), unlock: vi.fn() }
  const top = { navigator: { keyboard } }
  const canvas = {
    requestPointerLock: () => {
      document.pointerLockElement = canvas
      document.dispatchEvent(new Event('pointerlockchange'))
    },
  }
  const document = Object.assign(new EventTarget(), {
    fullscreenEnabled: true,
    fullscreenElement: null as HTMLElement | null,
    pointerLockElement: null as typeof canvas | null,
    exitPointerLock() {
      document.pointerLockElement = null
      document.dispatchEvent(new Event('pointerlockchange'))
    },
  })
  vi.stubGlobal('window', { top, setTimeout, clearTimeout })
  vi.stubGlobal('navigator', { keyboard: child })
  vi.stubGlobal('document', document)
  const locked = vi.fn()
  const unavailable = vi.fn()
  const pointer = new Pointer(canvas as unknown as HTMLCanvasElement, locked, vi.fn(), vi.fn(), unavailable)
  const fullscreen = () => {
    document.fullscreenElement = {} as HTMLElement
    document.dispatchEvent(new Event('fullscreenchange'))
  }
  return { pointer, keyboard, child, locked, unavailable, fullscreen }
}

afterEach(() => vi.unstubAllGlobals())

test('an embedded game requests Escape and F6 from the top level and releases only the lock it requested', () => {
  const { pointer, keyboard, child, locked, fullscreen } = fixture()
  expect(pointer.fullscreenAvailable).toBe(true)
  pointer.release()
  expect(keyboard.unlock).not.toHaveBeenCalled()

  pointer.request()
  expect(locked).toHaveBeenCalledOnce()
  expect(keyboard.lock).not.toHaveBeenCalled()
  fullscreen()
  expect(keyboard.lock).toHaveBeenCalledExactlyOnceWith(['Escape', 'F6'])
  expect(child.lock).not.toHaveBeenCalled()

  pointer.release()
  expect(keyboard.unlock).toHaveBeenCalledOnce()
  expect(pointer.active).toBe(false)
})

test('a denial of fullscreen keyboard capture keeps the active mouse lock', async () => {
  const { pointer, keyboard, unavailable, fullscreen } = fixture()
  keyboard.lock.mockRejectedValueOnce(new DOMException('Denied', 'NotAllowedError'))
  pointer.request()
  fullscreen()
  await Promise.resolve()
  expect(unavailable).toHaveBeenCalledOnce()
  expect(pointer.active).toBe(true)
})
