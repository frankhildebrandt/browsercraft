import { CanvasTexture } from 'three'
import { expect, test } from 'vitest'
import { ROD_LENGTH } from '../src/render/liner/crank-gear'
import { LinerWorks } from '../src/render/liner/works'

test.each([2, 3])('liner crank %i keeps its rod connected through a turn and stops on removal', kind => {
  const motion = new LinerWorks({ color: new CanvasTexture(), normal: new CanvasTexture() })
  const [webs, rod, head] = motion.create(new Uint8Array([1, 7, 3, kind]))
  const first = head.position.y
  for (let i = 1; i <= 24; i++) {
    motion.update(i / 8, 1, 0, 0)
    expect(rod.position.distanceTo(head.position)).toBeCloseTo(ROD_LENGTH, 10)
    expect(head.position.x).toBe(webs.position.x)
    expect(head.position.z).toBe(webs.position.z)
    const axis = kind === 2 ? 'z' : 'x'
    const side = kind === 2 ? rod.position.x - head.position.x : head.position.z - rod.position.z
    expect(Math.sin(rod.rotation[axis]) * ROD_LENGTH).toBeCloseTo(side, 10)
  }
  expect(head.position.y).not.toBeCloseTo(first, 3)
  motion.remove(webs)
  const stop = head.position.y
  motion.update(4, 1, 0, 0)
  expect(head.position.y).toBe(stop)
})
