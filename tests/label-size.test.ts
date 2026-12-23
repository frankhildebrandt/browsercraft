import { Group, Sprite, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { LABEL_NEAR, sizeLabel } from '../src/render/label-size'

test('a label keeps its size from afar and shrinks before the eye, back and forth without drifting', () => {
  const label = new Sprite(), figure = new Group()
  figure.position.set(5, 10, 0)
  label.position.y = 2
  label.scale.set(2, .5, 1)
  figure.add(label)
  const from = (distance: number) => { sizeLabel(label, new Vector3(5, 12, distance)); return label.scale.toArray() }
  expect(from(20)).toEqual([2, .5, 1])
  expect(from(LABEL_NEAR / 2)).toEqual([1, .25, .5])
  expect(from(LABEL_NEAR / 2)).toEqual([1, .25, .5])
  expect(from(LABEL_NEAR)).toEqual([2, .5, 1])
})
