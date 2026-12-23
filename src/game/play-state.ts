import { FixedStep } from 'slop3.js/simulation/step'
import type { State } from '../ui/ui'
import { isEditableTarget } from './input'
import type { Control } from './input'
import { SIMULATION_STEP as STEP } from './island-simulation'
import type { Pointer } from './pointer'

const MAX_STEPS = 5
const MENU_SCREENS = new Set<State>(['playing', 'pause', 'inventory', 'harbor', 'admin', 'island-map', 'character-editor', 'achievements',
  'dialogue', 'classes'])
const MAP_SCREENS = new Set<State>(['playing', 'pause', 'island-map'])
type MenuKey = Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey' |
  'target' | 'defaultPrevented' | 'repeat' | 'preventDefault' | 'stopPropagation'>

interface Availability { hasIsland: boolean; contextLost: boolean; updating: boolean; voyaging: boolean }

interface PlayEffects {
  pointer: Pick<Pointer, 'active' | 'release' | 'request'>
  availability(): Availability
  screenChanged(screen: State): void
  showMap(): void
  hideMap(): void
  showPause(detail: string | undefined, title: string | undefined, held: boolean): void
  resumeFeedback(): void
  preparePlay(): void
  activatePlay(control: Control): void
  clearMarks(): void
}

export class PlayState {
  private current: State = 'home'
  private readonly ticks = new FixedStep(STEP, MAX_STEPS)
  private mapFromPause = false

  constructor(private mouse: Control, private readonly effects: PlayEffects) {}

  get screen() { return this.current }
  get control() { return this.mouse }
  get needsPointer() { return this.screen === 'playing' && this.control === 'lock' && !this.effects.pointer.active }
  get frameBlend() { return this.screen === 'playing' ? this.ticks.blend : 1 }

  get frameMode() {
    if (this.screen === 'island-map') return 'map'
    if (this.screen === 'playing') return 'play'
    if (this.screen === 'pause' || this.screen === 'inventory' || this.screen === 'admin' || this.screen === 'character-editor' ||
      this.screen === 'achievements' || this.screen === 'dialogue' || this.screen === 'classes') return 'menu'
    return 'scene'
  }

  moveTo(screen: State, keepPointer = false) {
    if (this.screen === 'island-map' && screen !== 'island-map') this.effects.hideMap()
    this.current = screen
    this.ticks.reset()
    this.effects.screenChanged(screen)
    if (screen === 'playing') return
    if (screen !== 'sailing' && !keepPointer) this.effects.pointer.release()
    this.effects.clearMarks()
  }

  openMap() {
    const { hasIsland, updating } = this.effects.availability()
    if ((this.screen !== 'playing' && this.screen !== 'pause') || !hasIsland || updating) return
    this.mapFromPause = this.screen === 'pause'
    this.moveTo('island-map')
    this.effects.showMap()
  }

  closeMap() {
    if (this.screen !== 'island-map') return
    if (this.mapFromPause) this.pause()
    else this.resume(this.control)
  }

  depart() {
    this.moveTo('sailing')
    this.requestPointer()
  }

  requestPointer() {
    if (this.control === 'lock' && !this.effects.pointer.active) this.effects.pointer.request()
  }

  arrive() {
    if (this.screen === 'sailing') this.play(this.control)
  }

  pause(detail?: string, title?: string, keepPointer = false) {
    const { hasIsland, contextLost } = this.effects.availability()
    if (!hasIsland || contextLost) return
    const held = keepPointer && this.effects.pointer.active
    this.effects.showPause(detail, title, held)
    this.moveTo('pause', held)
  }

  resume(control: Control) {
    const { hasIsland, contextLost, updating } = this.effects.availability()
    if (!hasIsland || contextLost || updating || !this.canResumeScreen()) return
    this.effects.resumeFeedback()
    const { pointer } = this.effects
    if (control === 'drag') pointer.release()
    if (control === 'drag' || pointer.active) this.play(control)
    else pointer.request()
  }

  /** Go on playing after a return to the start point, or pause with `detail` when the mouse has to be caught again first. */
  revive(detail: string, title: string) {
    const { pointer } = this.effects
    if (this.screen === 'loading' && (this.control === 'drag' || pointer.active)) this.play(this.control)
    if (this.screen !== 'playing') this.pause(detail, title)
  }

  play(control: Control) {
    const { hasIsland, contextLost, voyaging } = this.effects.availability()
    if (!hasIsland || contextLost || voyaging || (!this.canResumeScreen() && this.screen !== 'sailing' && this.screen !== 'loading')) return
    this.effects.preparePlay()
    this.mouse = control
    this.moveTo('playing')
    this.effects.activatePlay(control)
  }

  pointerLost() {
    if (this.screen === 'playing' && this.control === 'lock') {
      this.pause()
      return 'required'
    }
    if (this.screen === 'pause') return 'released'
  }

  pointerUnavailable() {
    if (!this.canResumeScreen()) return false
    this.mouse = 'lock'
    this.pause()
    return true
  }

  menuKey(event: MenuKey) {
    const escape = event.key === 'Escape' || event.code === 'Escape'
    const mapKey = MAP_SCREENS.has(this.screen) &&
      (event.code === 'F6' || event.key === 'F6' || (event.code === 'KeyM' && !isEditableTarget(event.target))) &&
      !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey
    if ((!escape && !mapKey) || event.defaultPrevented || !MENU_SCREENS.has(this.screen)) return
    event.preventDefault()
    event.stopPropagation()
    if (event.repeat) return
    if (this.screen === 'island-map') this.closeMap()
    else if (mapKey) this.openMap()
    else if (this.screen === 'admin' || this.screen === 'harbor' || this.screen === 'character-editor' || this.screen === 'achievements' ||
      this.screen === 'dialogue' || this.screen === 'classes') return this.screen
    else if (this.screen === 'pause') this.resume(this.control)
    else this.pause(undefined, undefined, this.screen === 'playing' && this.control === 'lock')
  }

  advanceFrame(elapsed: number, step: (dt: number) => void) {
    if (this.screen !== 'playing') return
    this.ticks.advance(elapsed, step)
  }

  private canResumeScreen() {
    return this.screen === 'pause' || this.screen === 'inventory' || this.screen === 'island-map' || this.screen === 'dialogue' ||
      this.screen === 'classes'
  }
}
