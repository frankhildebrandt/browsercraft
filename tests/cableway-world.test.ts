import { expect, test } from 'vitest'
import { bodyClear } from '../src/game/player'
import { cablewayFrame, cablewaySeat, cablewayTimetable, CABLEWAY_SEATS } from '../src/world/cableway/service'
import { cellIndex } from '../src/world/grid'
import { surveyIsland } from '../src/world/island-survey'
import { World } from '../src/world/world'
import { terrainReader } from './metro-walk'

test('a streamed summit lift keeps its towers and every passenger clear on both strands', () => {
  const island = () => new World('Seilbahn', 'Hochgrat~wild', [], undefined, true, undefined, 1024, 'oval', 'alpen')
  const source = island(), client = island()
  const data = structuredClone(surveyIsland(source.terrain))
  const [route] = data.cableways
  expect(route.nodes.length).toBeGreaterThan(2)
  client.expectSurvey()
  expect(client.cableways).toHaveLength(0)
  client.terrain.prepareTrails = () => { throw new Error('Summit lift planned twice') }
  client.installSurvey(data)
  expect(client.cableways[0]).toBe(route)
  const construction = [...source.terrain.cablewayBlocks()].find(([[, y]]) => y > route.valley[1] + 15)!
  expect(client.generatedConstructionAt(cellIndex(...construction[0]))).toBe(construction[1])

  const read = terrainReader(source.terrain)
  const { period } = cablewayTimetable(route)
  for (let t = 0; t <= period; t += .12) {
    const frame = cablewayFrame(route, t)
    for (let seat = 0; seat < CABLEWAY_SEATS; seat++) {
      const position = cablewaySeat(frame, seat)
      expect(bodyClear(position, read), `seat ${seat} at ${position}`).toBe(true)
    }
  }
}, 60000)
