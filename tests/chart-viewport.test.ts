import { expect, test } from 'vitest'
import { ChartViewport } from 'slop3.js/navigation/viewport'

test('panning moves map points and zoom keeps the world point under the cursor', () => {
  const viewport = new ChartViewport()
  viewport.width = 800
  viewport.height = 500
  const point: [number, number] = [131, -82]
  const before = viewport.project(point)
  viewport.translate(-100, 45)
  const anchor = viewport.project(point)
  expect(anchor).toEqual([before[0] - 100, before[1] + 45])
  viewport.zoomAt(anchor, 1.25, .01, 3)
  expect(viewport.project(point)).toEqual(anchor)
  expect(viewport.scale).toBe(1.25)
})

test('the network overview fits long routes while preserving projection proportions', () => {
  const viewport = new ChartViewport()
  viewport.width = 800
  viewport.height = 500
  viewport.fit([[-1500, 500], [2500, 700]], 100, 50, .6)
  expect(viewport.project([-1500, 500])).toEqual([100, 235])
  expect(viewport.project([2500, 700])).toEqual([700, 265])
  viewport.fit([[100, -200]], 100, 50, .6)
  expect(viewport.project([100, -200])).toEqual([400, 250])
  expect(viewport.scale).toBe(.6)
})
