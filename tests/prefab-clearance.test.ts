import { expect, test } from 'vitest'
import { bodyClear } from '../src/game/player'
import { Terrain } from '../src/world/terrain'
import { terrainReader } from './metro-walk'
import bogenhof from '../scenes/bogenhof'
import wegzeichen from '../scenes/wegzeichen'

test('the first stair into the Bogenhof stays walkable under a neighbouring olive crown', () => {
  const { report } = bogenhof({ variante: '2' })
  expect(report.differences).toEqual([])
})

test('the approach to the olive press station leaves the paved way through the survey marker open', () => {
  const { report } = wegzeichen({ ort: 'wanderermal', variante: '2' })
  expect(report.differences).toEqual([])
})

test('the Windwehr has one walkable landing beyond its raised forecourt', () => {
  const t = new Terrain('windklamm:Feldstudie 0~reich', undefined, 1024, 'oval')
  const hall = t.surfacePrefabs.find(p => p.design.id === 'fjord-windbreak-hall')!
  const read = terrainReader(t)
  expect(hall.accessPoints).toHaveLength(1)
  const { at: [x, y, z] } = hall.accessPoints[0]
  expect(bodyClear([x + .5, y + 1, z + .5], read)).toBe(true)
})
