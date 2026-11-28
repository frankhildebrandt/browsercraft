import { expect, test } from 'vitest'
import { showsEquipment } from '../src/render/equipment-visibility'

const firstPerson = { third: false, playing: true, riding: false, photo: false }

test('hands and tools show in first person while playing on foot', () => {
  expect(showsEquipment(firstPerson)).toBe(true)
})

test('a photo shows the world without hands, tools or torches in view', () => {
  expect(showsEquipment({ ...firstPerson, photo: true })).toBe(false)
})

test('third person, menus and rides hide the first-person equipment', () => {
  expect(showsEquipment({ ...firstPerson, third: true })).toBe(false)
  expect(showsEquipment({ ...firstPerson, playing: false })).toBe(false)
  expect(showsEquipment({ ...firstPerson, riding: true })).toBe(false)
})
