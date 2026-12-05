import type { Movement } from './player'

export type Control = 'lock' | 'drag'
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

export function isEditableTarget(target: EventTarget | null) {
  if (!target) return false
  return target instanceof HTMLElement && Boolean(target.closest('input,textarea,select,[contenteditable]'))
}

export class InputManager {
  private control: Control | null = null
  private readonly keys = new Set<string>()
  private mine = false
  private place = false
  private mineTap = false
  private placeTap = false
  private forceTap = false
  private jumpTap = false
  private lastSpace: number | null = null
  private drag?: { x: number; y: number }

  constructor(private readonly canvas: HTMLCanvasElement, private readonly events: InputEvents) {
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
    window.addEventListener('blur', () => this.events.blur())
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.events.blur() })
    canvas.addEventListener('mousedown', this.onDown)
    window.addEventListener('mouseup', this.onUp)
    document.addEventListener('mousemove', this.onMove)
    canvas.addEventListener('contextmenu', event => { if (this.control) event.preventDefault() })
    canvas.addEventListener('wheel', this.onWheel, { passive: false })
  }

  activate(mode: Control | null) {
    this.control = mode
    this.clear()
    if (mode) this.canvas.focus({ preventScroll: true })
  }

  clear() {
    this.keys.clear()
    this.drag = undefined
    this.lastSpace = null
    this.jumpTap = false
    this.releaseActions()
  }

  releaseActions() {
    this.mine = this.place = this.mineTap = this.placeTap = this.forceTap = false
    this.keys.delete('KeyJ')
    this.keys.delete('KeyK')
  }

  movement(): Movement {
    const keys = this.keys
    const jump = this.jumpTap || keys.has('Space')
    this.jumpTap = false
    return {
      forward: Number(keys.has('KeyW')) - Number(keys.has('KeyS')),
      strafe: Number(keys.has('KeyD')) - Number(keys.has('KeyA')),
      jump, descend: keys.has('KeyQ'), fast: keys.has('ShiftLeft') || keys.has('ShiftRight'),
    }
  }

  actions() {
    const actions = {
      mine: this.miningHeld || this.mineTap,
      /** The mine action was pressed since the last step, which strikes at an aimed mob. */
      strike: this.mineTap,
      held: this.miningHeld,
      place: this.place || this.placeTap || (this.control === 'drag' && this.keys.has('KeyK')),
      interact: this.placeTap,
      force: this.forceTap || this.keys.has('ControlLeft') || this.keys.has('ControlRight'),
    }
    this.mineTap = this.placeTap = this.forceTap = false
    return actions
  }

  get miningHeld() {
    return this.mine || (this.control === 'drag' && this.keys.has('KeyJ'))
  }

  /** Whether the use action (right mouse button or K) is held down, which eats selected food. */
  get useHeld() {
    return this.place || (this.control === 'drag' && this.keys.has('KeyK'))
  }

  private onKeyDown = (event: KeyboardEvent) => {
    if (!this.control || isEditableTarget(event.target)) return
    const { code } = event
    if (code === 'F5' && (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)) return
    const slot = /^Digit([1-8])$/.exec(code)
    if (!TRACKED.has(code) && !slot) return
    event.preventDefault()
    if (event.repeat || this.keys.has(code)) return
    this.keys.add(code)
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
      this.lastSpace = null
      this.events.glide()
    }
    if (code === 'F2') this.events.photo()
    if (code === 'F3') this.events.debug()
    if (code === 'F5') this.events.creative()
    if (code === 'Space') this.pressSpace(event.timeStamp)
    if (this.control === 'drag' && code === 'KeyJ') this.mineTap = true
    if (this.control === 'drag' && code === 'KeyK') {
      this.placeTap = true
      this.forceTap = event.ctrlKey
    }
  }

  private pressSpace(time: number) {
    const previous = this.lastSpace
    const doubleTap = previous !== null && time - previous <= DOUBLE_TAP_MS
    this.lastSpace = doubleTap ? null : time
    this.jumpTap = !(doubleTap && this.events.fly())
  }

  private onKeyUp = ({ code }: KeyboardEvent) => {
    this.keys.delete(code)
    if (this.control === 'drag' && code === 'KeyJ') this.events.releasedMine()
  }

  private onDown = (event: MouseEvent) => {
    if (!this.control) return
    event.preventDefault()
    if (this.control === 'drag') {
      if (event.button === 0) this.drag = { x: event.clientX, y: event.clientY }
      return
    }
    if (document.pointerLockElement !== this.canvas) return
    if (event.button === 0) this.mine = this.mineTap = true
    if (event.button === 2) {
      this.place = this.placeTap = true
      this.forceTap = event.ctrlKey
    }
  }

  private onUp = ({ button }: MouseEvent) => {
    if (button === 0) {
      this.mine = false
      this.drag = undefined
      if (this.control === 'lock') this.events.releasedMine()
    }
    if (button === 2) this.place = false
  }

  private onMove = (event: MouseEvent) => {
    if (this.control === 'lock' && document.pointerLockElement === this.canvas) {
      this.events.look(event.movementX, event.movementY)
    } else if (this.control === 'drag' && this.drag) {
      if (!(event.buttons & 1)) {
        this.drag = undefined
        return
      }
      this.events.look(event.clientX - this.drag.x, event.clientY - this.drag.y)
      this.drag = { x: event.clientX, y: event.clientY }
    }
  }

  private onWheel = (event: WheelEvent) => {
    if (!this.control) return
    event.preventDefault()
    if (event.deltaY) this.events.select(Math.sign(event.deltaY), true)
  }
}
