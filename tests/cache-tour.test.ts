import { expect, test } from 'vitest'
import { cacheExpectations } from '../scenes/cache-tour/cache-tour'
import gezeitenarkade from '../scenes/gezeitenarkade'

test('cache expectations report scene progress right after the approach', () => {
  expect(Object.entries(cacheExpectations(true, { ebenen: 3 }))).toEqual([
    ['zugang', true], ['ebenen', 3], ['torGeoeffnet', true], ['fund', true], ['leuchtmoos', true], ['rueckweg', true],
  ])
  expect(cacheExpectations(false)).toMatchObject({ tor: true, torGeoeffnet: false })
})

test('a cache tour walks in, opens the gate, loots the chest and retraces its way back', () => {
  const { report } = gezeitenarkade({ variante: '0' })
  expect(report.differences).toEqual([])
  expect(report.measurements).toMatchObject({
    zugang: true, tor: true, torGeoeffnet: true, fund: true, leuchtmoos: true, rueckweg: true,
  })
  expect(report.measurements.varianten).toContain('Verschluss Eichentor')
})
