import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { operatesBlock } from '../src/game/interaction/operated-block'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { AREA, HEIGHT, type Vec3 } from '../src/world/grid'
import { islandClockMinutes, islandDayTime } from '../src/world/island-clock'
import type { PatternId } from '../src/world/weather'

test('the dial and the administration clock agree on every minute across midnight', () => {
  for (let minute = 0; minute < 24 * 60; minute++) {
    expect(islandClockMinutes(islandDayTime(minute))).toBe(minute)
  }
})

test('reading the hour dial follows the island clock, cloud cover and shelter', () => {
  const session = new Session('hours', 'Stundenhof', 'sonnengeoden:Stundenprobe~wild', 'collect')
  const { world } = session
  const dial: Vec3 = [7, 81, 7]
  world.acceptData(0, 0, world.request(0, 0).revision, new Uint16Array(AREA * HEIGHT))
  world.set(7, 80, 7, Block.Travertine)
  world.set(...dial, Block.HourDial)
  session.player.teleport({ position: [7.5, 80, 10.5], yaw: 0, pitch: 0 })
  const notices: string[] = []
  const use = new InteractionSystem(session, { notice: message => notices.push(message),
    useStation() {}, changed() {}, fireChanged() {} })
  function read(time: number, weather: PatternId) {
    session.island.applyAtmosphere({ time, weatherOverride: weather })
    use.step({ mine: false, place: true, force: false, interact: true }, .25, dial)
    expect(session.time).toBe(time)
    return notices.pop()
  }
  expect(operatesBlock(Block.HourDial)).toBe(true)
  expect(read(0, 'clear')).toContain('06:00')
  expect(read(123.25, 'clouds')).toContain('12:09')
  expect(read(240, 'clear')).toMatch(/Nacht/)
  expect(read(120, 'overcast')).toMatch(/Wolken/)
  expect(read(120, 'fog')).toMatch(/Nebel/)
  world.set(7, 84, 7, Block.Sandstone)
  expect(read(120, 'clear')).toMatch(/Schatten/)
  world.set(7, 84, 7, Block.Air)
  expect(read(120, 'clear')).toContain('12:00')
  use.step({ mine: false, place: true, force: false }, .25, dial)
  expect(notices).toEqual([])
  expect(world.baseAt(...dial)).toBe(Block.HourDial)
})
