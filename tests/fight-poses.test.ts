import { Object3D, Quaternion } from 'three'
import { expect, test } from 'vitest'
import { FightPoser } from '../src/render/characters/fight-poses'

const names = ['Koerper', 'Oberkoerper', 'Kopf', 'Arm_left', 'Unterarm_left', 'Arm_right', 'Unterarm_right']

/** The joints of a figure without any mesh. */
function rig() {
  const model = new Object3D()
  for (const name of names) model.add(Object.assign(new Object3D(), { name }))
  const joint = (name: string) => model.getObjectByName(name)!.quaternion
  /** The locomotion of the next frame puts every joint back. */
  const step = (poser: FightPoser, seconds: number) => {
    for (let past = 0; past < seconds - 1e-9; past += .02) {
      for (const name of names) joint(name).identity()
      poser.apply(.02)
    }
  }
  return { model, joint, step }
}

const rest = new Quaternion()

test('a figure at peace keeps the pose of its locomotion', () => {
  const { model, joint, step } = rig()
  const poser = new FightPoser(model)
  step(poser, .5)
  expect(poser.busy).toBe(false)
  for (const name of names) expect(joint(name).angleTo(rest)).toBe(0)
})

test('a blow swings the weapon arm and falls back into the guard, and putting the weapon away ends the pose', () => {
  const { model, joint, step } = rig()
  const poser = new FightPoser(model)
  poser.stand('close')
  step(poser, 1)
  const guard = joint('Arm_left').clone()
  expect(guard.angleTo(rest)).toBeGreaterThan(.3)
  poser.play('smash')
  step(poser, .24)
  expect(joint('Arm_left').angleTo(guard)).toBeGreaterThan(1)
  step(poser, 1.2)
  expect(joint('Arm_left').angleTo(guard)).toBeLessThan(.15)
  poser.stand()
  step(poser, 2)
  expect(poser.busy).toBe(false)
})

test('two cuts in a row come from opposite sides, and a spell is held until it is released', () => {
  const { model, joint, step } = rig()
  const poser = new FightPoser(model)
  const side = () => {
    poser.play('slash')
    step(poser, .14)
    const { y } = joint('Oberkoerper')
    step(poser, 1)
    return y
  }
  expect(Math.sign(side())).toBe(-Math.sign(side()))
  poser.keep('channel')
  step(poser, 2)
  const held = joint('Arm_right').clone()
  expect(held.angleTo(rest)).toBeGreaterThan(.8)
  poser.play('release')
  step(poser, 2)
  expect(joint('Arm_right').angleTo(rest)).toBeLessThan(.05)
})
