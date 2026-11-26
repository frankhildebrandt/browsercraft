import { expect, test } from 'vitest'
import { Group, Mesh } from 'three'
import { SIZE } from '../src/world/grid'
import { hideBelowMirror, UNMIRRORED_LAYER, WATER_LAYER, WATER_PLANE } from '../src/render/reflection'

const sectionAt = (y: number) => {
  const section = new Group()
  section.position.y = y
  const land = new Mesh(), water = new Mesh(), nested = new Group().add(new Mesh())
  water.layers.set(WATER_LAYER)
  section.add(land, water, nested)
  return { section, land, water, nested: nested.children[0] }
}

test('sections wholly below the mirror plane leave the mirror layer but keep their water surface layer', () => {
  const below = sectionAt(Math.floor(WATER_PLANE / SIZE) * SIZE - SIZE)
  hideBelowMirror(below.section)
  expect(below.land.layers.mask).toBe(1 << UNMIRRORED_LAYER)
  expect(below.nested.layers.mask).toBe(1 << UNMIRRORED_LAYER)
  expect(below.water.layers.mask).toBe(1 << WATER_LAYER)
})

test('a section that reaches the mirror plane stays reflected', () => {
  const shore = sectionAt(Math.floor(WATER_PLANE / SIZE) * SIZE)
  hideBelowMirror(shore.section)
  expect(shore.land.layers.mask).toBe(1)
})
