import { Buttons, DoubleTap } from 'slop3.js/input/buttons'
import { CanvasControls, type CanvasMode } from 'slop3.js/input/canvas'
import type { Movement } from './player'

export { isEditableTarget } from 'slop3.js/input/canvas'
export type Control = CanvasMode
interface InputEvents {
  look(dx: number, dy: number): void
  select(index: number, relative: boolean): void
  inventory(): void
  harbor(): void
  metro(): void
  fly(): boolean
  glide(): void
  torch(): void
  creative(): void
  view(): void
  blur(): void
  debug(): void
  photo(): void
  releasedMine(): void
  /** Select the next mob ahead. */
  target(): void
  /** Switch the number keys between the hotbar and the ability bar. */
  combatBar(): void
  classes(): void
}

const TRACKED = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight',
  'KeyQ', 'KeyF', 'KeyG', 'KeyE', 'KeyJ', 'KeyK', 'KeyV', 'KeyT', 'KeyR', 'F2', 'F3', 'F5', 'Tab', 'KeyX', 'KeyC',
])
const DOUBLE_TAP_MS = 300

export class InputManager {
  private readonly controls: CanvasControls
  private readonly keys = new Buttons()
  private readonly action = new Buttons<'mine' | 'place'>()
  private readonly jump = new DoubleTap(DOUBLE_TAP_MS)
  private jumpTap = false

  constructor(canvas: HTMLCanvasElement, private readonly events: InputEvents) {
    this.controls = new CanvasControls(canvas, {
      look: (x, y) => events.look(x, y),
      wheel: step => events.select(step, true),
      blur: () => events.blur(),
      keyDown: event => this.onKeyDown(event),
      keyUp: ({ code }) => {
        this.keys.release(code)
        if (this.controls.mode !== 'drag') return
        if (code === 'KeyJ') this.releaseMine()
        if (code === 'KeyK') this.action.release('place')
      },
      down: event => {
        if (event.button === 0) this.action.press('mine')
        if (event.button === 2) this.action.press('place', event.ctrlKey)
      },
      up: ({ button }) => {
        if (button === 0) this.releaseMine()
        if (button === 2) this.action.release('place')
      },
    })
  }

  activate(mode: Control | null) {
    this.clear()
    this.controls.activate(mode)
  }

  clear() {
    this.keys.clear()
    this.controls.clear()
    this.jump.reset()
    this.jumpTap = false
    this.releaseActions()
  }

  releaseActions() {
    this.action.clear()
    this.keys.release('KeyJ')
    this.keys.release('KeyK')
  }

  movement(): Movement {
    const keys = this.keys
    const jump = this.jumpTap || keys.has('Space')
    this.jumpTap = false
    return {
      forward: keys.axis('KeyW', 'KeyS'),
      strafe: keys.axis('KeyD', 'KeyA'),
      jump, descend: keys.has('KeyQ'), fast: keys.has('ShiftLeft') || keys.has('ShiftRight'),
    }
  }

  actions() {
    const mine = this.action.take('mine')
    const place = this.action.take('place')
    return {
      mine: mine.held || mine.pressed, strike: mine.pressed, held: mine.held,
      place: place.held || place.pressed, interact: place.pressed,
      force: place.modified || this.keys.has('ControlLeft') || this.keys.has('ControlRight'),
    }
  }

  get miningHeld() { return this.action.has('mine') }
  get useHeld() { return this.action.has('place') }

  private releaseMine() {
    this.action.release('mine')
    this.events.releasedMine()
  }

  private onKeyDown(event: KeyboardEvent) {
    const { code } = event
    if (code === 'F5' && (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)) return
    const slot = /^Digit([1-8])$/.exec(code)
    if (!TRACKED.has(code) && !slot) return
    event.preventDefault()
    if (event.repeat || !this.keys.press(code)) return
    if (slot) this.events.select(Number(slot[1]) - 1, false)
    if (code === 'KeyE') this.events.inventory()
    if (code === 'KeyR') this.events.metro()
    if (code === 'KeyT') this.events.harbor()
    if (code === 'KeyV') this.events.view()
    if (code === 'KeyG') this.events.torch()
    if (code === 'Tab') this.events.target()
    if (code === 'KeyX') this.events.combatBar()
    if (code === 'KeyC') this.events.classes()
    if (code === 'KeyF') {
      this.jump.reset()
      this.events.glide()
    }
    if (code === 'F2') this.events.photo()
    if (code === 'F3') this.events.debug()
    if (code === 'F5') this.events.creative()
    if (code === 'Space') this.jumpTap = !(this.jump.press(event.timeStamp) && this.events.fly())
    if (this.controls.mode === 'drag' && code === 'KeyJ') this.action.press('mine')
    if (this.controls.mode === 'drag' && code === 'KeyK') this.action.press('place', event.ctrlKey)
  }
}
