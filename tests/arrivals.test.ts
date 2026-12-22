import { Object3D } from 'three'
import { expect, test, vi } from 'vitest'
import { Arrivals } from '../src/render/arrivals'

test('a figure entering during play stays hidden until its shaders are linked', () => {
  const open = vi.fn(() => false)
  const arrivals = new Arrivals({ open })
  arrivals.reveal()
  expect(open).not.toHaveBeenCalled()
  const wolf = new Object3D()
  arrivals.add(wolf)
  arrivals.reveal()
  expect(wolf.visible).toBe(false)
  open.mockReturnValue(true)
  arrivals.reveal()
  expect(wolf.visible).toBe(true)
  arrivals.reveal()
  expect(open).toHaveBeenCalledTimes(2)
})
