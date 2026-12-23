import { expect, test } from 'vitest'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayState } from '../src/game/play-state'

function setup(control: 'drag' | 'lock', active = false) {
  const availability = { hasIsland: true, contextLost: false, updating: false, voyaging: false }
  const calls: string[] = []
  const pointer = {
    active,
    release() { this.active = false; calls.push('release') },
    request() { calls.push('request') },
  }
  const state = new PlayState(control, {
    pointer, availability: () => availability,
    screenChanged: screen => calls.push(screen),
    showMap: () => calls.push('show-map'), hideMap: () => calls.push('hide-map'),
    showPause: (_detail, _title, held) => calls.push(held ? 'pause-held' : 'pause-released'),
    resumeFeedback: () => calls.push('resume-sound'),
    preparePlay: () => calls.push('resume-island'),
    activatePlay: control => calls.push(`input-${control}`),
    clearMarks: () => {},
  })
  state.moveTo('playing')
  calls.length = 0
  return { state, calls, pointer, availability }
}

function key(code: string, options: { repeat?: boolean; ctrlKey?: boolean } = {}) {
  return {
    key: code, code, target: null, repeat: false, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false,
    defaultPrevented: false, propagationStopped: false, ...options,
    preventDefault() { this.defaultPrevented = true },
    stopPropagation() { this.propagationStopped = true },
  }
}

test('the map freezes play and reopens input only after pointer capture', () => {
  const { state, calls, pointer } = setup('lock', true)
  let steps = 0
  const step = () => { steps++ }
  state.advanceFrame(SIMULATION_STEP / 2, step)
  const release = pointer.release.bind(pointer)
  pointer.release = () => {
    release()
    state.pointerLost()
  }
  const open = key('F6')
  state.menuKey(open)
  expect(open.defaultPrevented).toBe(true)
  expect(open.propagationStopped).toBe(true)
  expect(state.frameMode).toBe('map')
  expect(calls).toEqual(['island-map', 'release', 'show-map'])

  state.advanceFrame(1, step)
  state.menuKey(key('F6', { ctrlKey: true }))
  const repeated = key('F6', { repeat: true })
  state.menuKey(repeated)
  expect(repeated.defaultPrevented).toBe(true)
  expect(state.screen).toBe('island-map')
  expect(steps).toBe(0)

  const toggle = key('F6')
  state.menuKey(toggle)
  expect(toggle.propagationStopped).toBe(true)
  expect(calls.slice(-2)).toEqual(['resume-sound', 'request'])
  expect(state.screen).toBe('island-map')
  pointer.active = true
  state.play('lock')
  expect(calls.slice(-4)).toEqual(['resume-island', 'hide-map', 'playing', 'input-lock'])
  state.advanceFrame(SIMULATION_STEP / 2, step)
  expect(steps).toBe(0)
  state.advanceFrame(SIMULATION_STEP / 2, step)
  expect(steps).toBe(1)
})

test('Escape pauses with capture held, and releasing capture leaves drag available', () => {
  const { state, calls, pointer } = setup('lock', true)
  state.menuKey(key('Escape'))
  expect(state.frameMode).toBe('menu')
  expect(calls).toEqual(['pause-held', 'pause'])
  expect(pointer.active).toBe(true)
  let steps = 0
  state.advanceFrame(1, () => { steps++ })
  expect(steps).toBe(0)

  pointer.active = false
  expect(state.pointerLost()).toBe('released')
  state.resume('drag')
  expect(state.screen).toBe('playing')
  expect(state.control).toBe('drag')
  expect(calls.slice(-5)).toEqual(['resume-sound', 'release', 'resume-island', 'playing', 'input-drag'])
})

test('F6 opens the island map from pause and closes it back to pause', () => {
  const { state, calls } = setup('lock')
  state.pause()
  const open = key('F6')
  state.menuKey(open)
  expect(open.defaultPrevented).toBe(true)
  expect(state.screen).toBe('island-map')
  state.menuKey(key('F6'))
  expect(state.screen).toBe('pause')
  expect(calls).not.toContain('request')
})

test('M toggles the island map in drag mode and ignores browser modifier shortcuts', () => {
  const { state } = setup('drag')
  state.menuKey(key('KeyM', { ctrlKey: true }))
  expect(state.screen).toBe('playing')
  state.menuKey(key('KeyM'))
  expect(state.screen).toBe('island-map')
  state.menuKey(key('KeyM'))
  expect(state.screen).toBe('playing')
})

test('a slow frame runs up to five ticks and stops immediately when play ends', () => {
  const { state } = setup('drag')
  const steps: number[] = []
  state.advanceFrame(1, dt => steps.push(dt))
  expect(steps).toEqual(Array(5).fill(SIMULATION_STEP))

  steps.length = 0
  state.advanceFrame(1, dt => {
    steps.push(dt)
    state.pause()
  })
  expect(steps).toEqual([SIMULATION_STEP])
  expect(state.screen).toBe('pause')
})

test('a refused pointer request leaves the map for the pause menu', () => {
  const { state, calls } = setup('lock')
  state.openMap()
  state.closeMap()
  expect(state.pointerUnavailable()).toBe(true)
  expect(state.screen).toBe('pause')
  expect(calls.slice(-4)).toEqual(['pause-released', 'hide-map', 'pause', 'release'])
})

test('departure requests mouse capture and the automatic landing keeps it', () => {
  const { state, calls, pointer, availability } = setup('lock', true)
  state.moveTo('harbor')
  availability.voyaging = true
  state.depart()
  expect(calls.slice(-2)).toEqual(['sailing', 'request'])
  pointer.active = true
  state.play('lock')
  expect(state.screen).toBe('sailing')

  availability.voyaging = false
  state.arrive()
  expect(calls.slice(-3)).toEqual(['resume-island', 'playing', 'input-lock'])
  expect(pointer.active).toBe(true)
  expect(state.needsPointer).toBe(false)
})

test('a refused capture can be retried after landing without switching to drag', () => {
  const { state, calls, pointer } = setup('lock')
  state.depart()
  expect(state.pointerUnavailable()).toBe(false)
  state.arrive()
  expect(state.control).toBe('lock')
  expect(state.needsPointer).toBe(true)
  state.requestPointer()
  expect(calls.at(-1)).toBe('request')
  pointer.active = true
  expect(state.needsPointer).toBe(false)
})

test('a voyage keeps drag controls when the player chose them', () => {
  const { state, calls } = setup('drag')
  state.depart()
  state.arrive()
  expect(calls).toEqual(['sailing', 'resume-island', 'playing', 'input-drag'])
  expect(state.needsPointer).toBe(false)
})

test('the character editor keeps the island paused until the player returns to the pause menu', () => {
  const { state, pointer } = setup('lock', true)
  state.pause(undefined, undefined, true)
  state.moveTo('character-editor')

  let steps = 0
  state.advanceFrame(1, () => { steps++ })
  state.resume('drag')
  expect(steps).toBe(0)
  expect(pointer.active).toBe(false)
  expect(state.screen).toBe('character-editor')
  expect(state.menuKey(key('Escape'))).toBe('character-editor')

  state.pause()
  expect(state.screen).toBe('pause')
  expect(state.control).toBe('lock')
})

test('a dialogue keeps the world drawn like a menu, Escape asks to end it and it can resume play', () => {
  const { state, calls } = setup('drag')
  state.moveTo('dialogue')
  expect(state.frameMode).toBe('menu')
  const escape = key('Escape')
  expect(state.menuKey(escape)).toBe('dialogue')
  expect(escape.defaultPrevented).toBe(true)
  state.resume('drag')
  expect(state.screen).toBe('playing')
  expect(calls).toContain('playing')
})

test('after a defeat play goes on without a click, unless the mouse was let go meanwhile', () => {
  const held = setup('lock', true)
  held.state.moveTo('loading', true)
  held.state.revive('Besiegt', 'Zurück')
  expect(held.state.screen).toBe('playing')
  expect(held.calls).not.toContain('release')
  const lost = setup('lock', true)
  lost.state.moveTo('loading', true)
  lost.pointer.active = false
  lost.state.revive('Besiegt', 'Zurück')
  expect(lost.state.screen).toBe('pause')
  const drag = setup('drag')
  drag.state.moveTo('loading', true)
  drag.state.revive('Besiegt', 'Zurück')
  expect(drag.state.screen).toBe('playing')
})
