import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { PlayerController } from '../src/game/player'
import { Block } from '../src/world/block-ids'
import { cellCoordinates, chunkOf, columnIndex, columnKey, localOf, VARIED_TRAILS_GENERATOR_VERSION,
  WIDE_TRAILS_GENERATOR_VERSION, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { World } from '../src/world/world'

const seed = 'alpen:Graubünden-0~reich'
const ridgeSeed = 'alpen:Graubünden-3~reich'

function readTerrain(terrain: Terrain) {
  const columns = new Map<string, Uint16Array>()
  return (x: number, y: number, z: number) => {
    const cx = chunkOf(x), cz = chunkOf(z), key = columnKey(cx, cz)
    if (!columns.has(key)) columns.set(key, terrain.generate(cx, cz))
    return columns.get(key)![columnIndex(localOf(x), y, localOf(z))] ?? Block.Air
  }
}

function walkTo(player: PlayerController, [x, , z]: Vec3) {
  for (let frame = 0; frame < 120; frame++) {
    const [px, , pz] = player.pose.position
    const dx = x + .5 - px, dz = z + .5 - pz
    if (Math.hypot(dx, dz) < .04) return
    player.pose.yaw = Math.atan2(-dx, -dz)
    player.step({ forward: .45, strafe: 0, fast: false, descend: false, jump: false }, 1 / 60)
  }
  throw new Error(`Blocked walking from ${player.pose.position} to ${x},${z}`)
}

test.each([
  { seed, version: WIDE_TRAILS_GENERATOR_VERSION, design: 'gipfelkreuz', widths: [4] },
  { seed: 'alpen:Graubünden-10~reich', version: WIDE_TRAILS_GENERATOR_VERSION, design: 'umgekehrtes-gipfelkreuz', widths: [4] },
  { seed: ridgeSeed, version: VARIED_TRAILS_GENERATOR_VERSION, design: 'gipfelkreuz', widths: [2, 4] },
  { seed: 'alpen:Graubünden-10~reich', version: VARIED_TRAILS_GENERATOR_VERSION, design: 'umgekehrtes-gipfelkreuz', widths: [2, 3, 4] },
])('the ascent in $seed reaches $design without jumps in generator $version', ({ seed, version, design, widths }) => {
  const terrain = new Terrain(seed, version, 768, 'oval')
  const trail = terrain.hikingTrails.find(trail => trail.cross.design.id === design)!
  expect(trail).toBeDefined()
  const grade = trail.grade!
  const read = readTerrain(terrain)
  const [fx, fy, fz] = grade.centers[0]
  const player = new PlayerController({ position: [fx + .5, fy + 2.001, fz + .5], yaw: 0, pitch: 0 }, read)
  const lampRows: number[] = []
  const side = grade.axis === 0 ? 2 : 0
  expect([...new Set(grade.rows.map(row => row.cells.length))].sort()).toEqual(widths)
  for (const [i, row] of grade.rows.entries()) {
    if (i < grade.rows.length - 1) for (const cell of row.cells) {
      const surface = cell.surface ?? Block.GardenPaving
      expect(read(...cell.at)).toBe(surface)
      expect(terrain.sampleSurface(cell.at[0], cell.at[2])).toEqual([cell.at[1], surface])
      if (cell.stair !== undefined) expect(read(cell.at[0], cell.at[1] + 1, cell.at[2])).toBe(cell.stair)
    }
    for (const [edge, offset] of [[row.cells[0], -1], [row.cells.at(-1)!, 1]] as const) {
      const [x, , z] = edge.at
      const lx = side === 0 ? x + offset : x, lz = side === 2 ? z + offset : z
      const y = terrain.surface(lx, lz)
      if ([Block.CopperLantern, Block.QuartzLantern].some(block => block === read(lx, y + 2, lz))) {
        expect(read(lx, y + 1, lz)).toBe(Block.StoneFence)
        lampRows.push(i)
      }
    }
    const next = grade.rows[i + 1]
    if (!next) continue
    const destination = next === grade.rows.at(-1)
    const shared = next.cells.filter(cell => row.cells.some(candidate => candidate.at[side] === cell.at[side]))
    const crossing = (destination ? shared.find(cell => cell.at[side] !== next.center[side]) :
      shared.find(cell => cell.at[side] === next.center[side]) ?? shared[0])!
    const lane = row.cells.find(cell => cell.at[side] === crossing.at[side])!
    walkTo(player, lane.at)
    walkTo(player, crossing.at)
    if (!destination) walkTo(player, next.center)
  }
  expect(player.pose.position[1]).toBeCloseTo(grade.centers.at(-1)![1] + 1, 2)
  expect(lampRows.length).toBeGreaterThan(3)
  expect(lampRows.some((row, i) => i > 0 && row - lampRows[i - 1] >= 20)).toBe(true)

  const [hx, hy, hz] = trail.hutApproach[0]
  player.teleport({ position: [hx + .5, hy + 1.001, hz + .5], yaw: 0, pitch: 0 })
  for (const cell of trail.hutApproach) walkTo(player, cell)
  walkTo(player, trail.hut.world(0, 0, 1))
})

test('ridge paths bend in both directions and use supported rope and timber railings outside the walkway', () => {
  const terrain = new Terrain(ridgeSeed, VARIED_TRAILS_GENERATOR_VERSION, 768, 'oval')
  expect(terrain.hikingTrails.some(({ grade }) => {
    const side = grade!.axis === 0 ? 2 : 0
    const turns = new Set(grade!.centers.slice(1).map((center, i) => Math.sign(center[side] - grade!.centers[i][side])))
    return turns.has(-1) && turns.has(1)
  })).toBe(true)
  expect(terrain.hikingTrails.some(({ grade }) =>
    grade!.rows.some(row => row.cells.every(cell => cell.surface === Block.LarchBoards)))).toBe(true)

  const read = readTerrain(terrain)
  const rails = [...terrain.trailRailBlocks()]
  expect(rails.map(([, block]) => block)).toEqual(expect.arrayContaining([Block.RidgeHandrail, Block.RidgeRope]))
  const walkway = new Set(terrain.hikingTrails.flatMap(trail => trail.grade!.rows.flatMap(row => row.cells.map(cell =>
    columnKey(cell.at[0], cell.at[2])))))
  for (const [[x, y, z], block] of rails) {
    expect(walkway.has(columnKey(x, z))).toBe(false)
    expect(read(x, y, z)).toBe(block)
    expect(read(x, y - 1, z)).not.toBe(Block.Air)
  }
})

test('sparse trail lanterns are visible at a distance before loading their chunks', () => {
  const world = new World('trail-lanterns', seed, [], undefined, true, undefined, 768, 'oval')
  const lanterns = [...world.terrain.trailLanternBlocks()].filter(([, block]) => blocks[block]?.light)
  const lights = new Set([...world.islandLightBlocks()].map(source => source?.cell.join()))
  expect(world.columns.size).toBe(0)
  expect(lanterns.length).toBeGreaterThan(3)
  const cells = new Set([...world.constructionBlocks()].map(([index]) => cellCoordinates(index).join()))
  for (const [cell] of lanterns) {
    expect(lights.has(cell.join())).toBe(true)
    expect(cells.has(cell.join())).toBe(true)
  }
})
