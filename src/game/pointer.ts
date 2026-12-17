import { PointerLock } from 'slop3.js/input/pointer-lock'

/** In fullscreen, reserve Escape and F6 for the game menu. */
export class Pointer extends PointerLock {
  constructor(canvas: HTMLCanvasElement, locked: () => void, lost: () => void, unavailable: () => void,
    keyboardUnavailable: () => void, onMenuKey?: (event: KeyboardEvent) => void) {
    super(canvas, { locked, lost, unavailable, keyboardUnavailable, onMenuKey, keys: ['Escape', 'F6'] })
  }
}
