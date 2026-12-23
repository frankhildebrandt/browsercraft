import { expect, test } from 'vitest'
import { ShaderGate } from '../src/render/shader-gate'

function driver() {
  const programs: { id: number; ready: boolean; isReady(): boolean }[] = []
  const add = () => {
    const program = { id: programs.length, ready: false, isReady: () => program.ready }
    programs.push(program)
  }
  let materials = 0
  let compiled = 0
  const gate = new ShaderGate(() => {
    compiled++
    while (programs.length < materials) add()
  }, () => programs)
  return { gate, programs, require: (count: number) => { materials = count }, get compiled() { return compiled } }
}

test('the gate stays shut until the driver has linked every new shader', () => {
  const { gate, programs, require } = driver()
  require(2)
  expect(gate.open()).toBe(false)
  programs[0].ready = true
  expect(gate.open()).toBe(false)
  programs[1].ready = true
  expect(gate.open()).toBe(true)
})

test('waiting never starts another compile, and late materials shut the gate again', () => {
  const state = driver()
  state.require(1)
  state.gate.open()
  state.gate.open()
  expect(state.compiled).toBe(1)
  state.programs[0].ready = true
  state.require(2)
  expect(state.gate.open()).toBe(false)
  state.programs[1].ready = true
  expect(state.gate.open()).toBe(true)
})

test('a scene without new shaders passes at once and costs no waiting time', () => {
  const { gate } = driver()
  expect(gate.open()).toBe(true)
  expect(gate.waitedMs).toBe(0)
})
