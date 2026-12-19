import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { PlayerController } from '../src/game/player'
import { Block } from '../src/world/block-ids'
import type { Vec3 } from '../src/world/grid'
import { LUNAR_GRAVITY } from '../src/world/moon/gravity'
import { bend } from '../src/world/moon/prefabs/glutgraeben/glass-garden/path'
import { ladder } from '../src/world/moon/prefabs/glutgraeben/rift-forge/way-out'
import type { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { lunarSites, walkSites } from './support/lunar-site'
import { accessStart, center, tour } from './support/prefab-tour'

/** The local height of the floor a chest stands on. */
const floorBelow = (site: IslandPrefab, chest = 0) => site.chests[chest].at[1] - site.y - 1

const still = { forward: 0, strafe: 0, jump: false, descend: false, fast: false }

/**
 * Scramble through local waypoints under the pull of a moon and return the local height of the feet at the end.
 * Wherever the walk stalls, the visitor jumps and pulls up on the ledge in front.
 */
function scramble(site: IslandPrefab, read: (x: number, y: number, z: number) => number, start: Vec3, stops: readonly Vec3[]) {
  const player = new PlayerController({ position: center(site.world(...start)), yaw: 0, pitch: 0 }, read, undefined, LUNAR_GRAVITY)
  for (const stop of stops) {
    const [tx, , tz] = center(site.world(...stop))
    let jump = false
    for (let tick = 0; tick < 900; tick++) {
      const [x, , z] = player.pose.position
      if (Math.hypot(x - tx, z - tz) < .25) break
      player.pose.yaw = Math.atan2(x - tx, z - tz)
      jump = player.step({ ...still, forward: .8, jump }, SIMULATION_STEP) < .01
    }
    player.stopHorizontal()
    for (let tick = 0; tick < 300 && !player.grounded; tick++) player.step(still, SIMULATION_STEP)
  }
  return player.pose.position[1] - site.y
}

/** Down the square stair in flights of five until the gallery, then round its ring to the balcony in the west. */
function stair(floor: number): Vec3[] {
  const corners = [[3, 3], [3, -3], [-3, -3], [-3, 3]] as const
  const flights = Math.ceil(-floor / 5)
  const landings = Array.from({ length: flights + 1 }, (_, flight): Vec3 =>
    [corners[flight % 4][0], 1 + Math.max(floor, -5 * flight), corners[flight % 4][1]])
  const ring = { 2: [], 3: [[-4, 4], [-6, 3]], 4: [[3, -3], [-3, -3]] }[flights] ?? []
  return [...landings, ...ring.map(([x, z]): Vec3 => [x, floor + 1, z])]
}

test('the rift forge leads from bank to bank, past its anvil and down to the tablet above the embers', () => {
  const looks = walkSites('glutgraeben', 'mond-risschmiede', site => {
    const floor = floorBelow(site)
    return { Glut: [[0, 1, 16], [0, 1, 6], [-3, 1, 5], [-5, 1, 2], [-5, 1, -5], [0, 1, -6], [0, 1, -18], [0, 1, -6], [-3, 1, -5],
      [-3, 1, 5], [0, 1, 6], ...stair(floor), [-10, floor + 1, 0]] }
  })
  expect(looks).toBeGreaterThan(3)
}, 120_000)

test('no pit opens in the corners between the gallery of the forge and its balcony', () => {
  for (const { site, read } of lunarSites('glutgraeben', 'mond-risschmiede')) for (const z of [-5, 5]) {
    expect(read(...site.world(-7, floorBelow(site), z))).toBe(Block.ScorchedKeystone)
  }
}, 120_000)

test('whoever stands between wrist and heat pipe at the bottom of a narrow cleft climbs up to the gallery', () => {
  let climbed = 0
  for (const { seed, site, read } of lunarSites('glutgraeben', 'mond-risschmiede', 17)) {
    if (seed < 14) continue
    const floor = floorBelow(site)
    for (const side of [1, -1] as const) {
      const { foot: [x, y, z], pier } = ladder(site, side)
      if (floor - y < 2) continue
      const valley = [13, 12, 11, 10, 9].map((row): Vec3 => {
        const column = Array.from({ length: 17 }, (_, i) => i - 8).reduce((best, at) => site.ground(at, row * side) < site.ground(best, row * side) ? at : best)
        return [column, site.ground(column, row * side) + 1, row * side]
      })
      const landing: Vec3 = [x + pier[0], floor + 1, z + pier[1]]
      expect(scramble(site, read, valley[0], [...valley.slice(1), [x, y, z], landing]), `Selene-${seed}, Seite ${side}`).toBeGreaterThan(floor + .9)
      climbed++
    }
  }
  expect(climbed).toBeGreaterThan(3)
}, 120_000)

test('the heat catcher opens its turbine hall and the control room above the plain', () => {
  const looks = walkSites('glutgraeben', 'mond-waermefaenger', { Leitstand: [[-4, 1, 8], [-4, 1, 1], [4, 1, 1], [-4, 1, 1], [-4, 1, 5], [-3, 1, 4],
    [2, 5, 4], [3, 5, 4], [3, 5, 7], [6, 5, 7]] })
  expect(looks).toBeGreaterThan(3)
}, 120_000)

test('whoever arrives from the station finds the service door, and whoever falls into the bore climbs out again', () => {
  for (const { seed, site, read } of lunarSites('glutgraeben', 'mond-waermefaenger')) {
    expect(site.accessPoints).toHaveLength(2)
    const bottom = site.world(-15, -7, 12)
    expect(tour(site, read, accessStart(site), [[-6, 1, -14], [-6, 1, -4]], LUNAR_GRAVITY), `Hintertür auf Selene-${seed}`).toBe('angekommen')
    expect(tour(site, read, bottom, [[-16, -7, 12], [-16, 1, 14], [-16, 1, 16]], LUNAR_GRAVITY), `Bohrung auf Selene-${seed}`).toBe('angekommen')
  }
}, 120_000)

test('whoever climbs down between the pipes of the heat catcher gets out over the crates', () => {
  for (const { seed, site, read } of lunarSites('glutgraeben', 'mond-waermefaenger')) {
    expect(scramble(site, read, [-13, 4, 0], [[-19, 1, 0]]), `Selene-${seed}`).toBeLessThan(1.5)
  }
}, 120_000)

test('the winding path of the glass garden runs through the pavilion and out again', () => {
  const along = (...rows: number[]) => rows.map((z): Vec3 => [bend(z), 1, z])
  const looks = walkSites('glutgraeben', 'mond-glasgarten', {
    Pfad: [...along(15, 12, 9, 7), [0, 1, 5], [3, 1, 3], [3, 1, 0], [3, 1, -3], [0, 1, -5], ...along(-7, -9, -12, -15, -17)],
  })
  expect(looks).toBeGreaterThan(3)
}, 120_000)

test('each posture of the ember keepers lets visitors come close to the fire and to what they keep', () => {
  const routes: Record<string, Vec3[]> = {
    kniend: [[3, 1, 6], [3, 1, 2], [0, 1, 0], [0, 1, -1]],
    versunken: [[4, 1, 9], [16, 1, 10], [16, 1, -15], [0, 1, -15], [0, 1, -7]],
    'offene Hand': [[2, 1, 6], [2, 1, 1], [0, 1, 0]],
  }
  walkSites('glutgraeben', 'mond-gluthueter', site => {
    const posture = String(site.configuration.get('Haltung'))
    return { [posture]: routes[posture] }
  })
}, 120_000)

test('nothing stands between the fireside and the eyes of a buried head', () => {
  for (const { site, read } of lunarSites('glutgraeben', 'mond-gluthueter')) {
    if (site.configuration.get('Haltung') !== 'versunken') continue
    for (const x of [-3, 3]) {
      expect(read(...site.world(x, 7, -1))).toBe(Block.Glow)
      for (let step = 1; step <= 20; step++) {
        const t = step / 20, cell = site.world(Math.round(x * t), Math.round(3 + 4 * t), Math.round(10 - 10 * t))
        expect(blocks[read(...cell)]?.occludes ?? false, String(cell)).toBe(false)
      }
    }
  }
}, 120_000)
