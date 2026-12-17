import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { cableState } from '../src/blocks/families/bridge-cable'
import { architectureDirections } from '../src/blocks/geometry'
import { PlayerController } from '../src/game/player'
import { architectureStates } from '../src/world/architecture-blocks'
import { Block } from '../src/world/block-ids'
import { biomes, type IslandBiome } from '../src/world/biomes'
import { bridgeStyle } from '../src/world/bridge-style'
import { islandLayoutSeed } from '../src/world/expedition-density'
import { BIOME_TRAILS_GENERATOR_VERSION, CONNECTED_PREFABS_GENERATOR_VERSION, SHARED_TRAILS_GENERATOR_VERSION, chunkOf, columnIndex, columnKey,
  TRAIL_NETWORK_GENERATOR_VERSION, LANTERN_TRAILS_GENERATOR_VERSION, METRO_RUNNING_GRADE_GENERATOR_VERSION, WALKING_GRADE_GENERATOR_VERSION, localOf, type Vec3 } from '../src/world/grid'
import { islandTrailChart } from '../src/world/island-trail-chart'
import { seedHash } from '../src/world/noise'
import { PrefabColumn } from '../src/world/prefabs/prefab-column'
import { Terrain } from '../src/world/terrain'
import type { TrailCell } from '../src/world/graded-trail'
import { trailChartLines } from '../src/world/trail-chart-lines'
import { trailTunnelRoof } from '../src/world/trail-headroom'
import { TrailJunctions } from '../src/world/trail-junctions'
import { suspensionTrail, suspendedRanges } from '../src/world/suspension-trail'
import { trailMaterials } from '../src/world/trail-engineering'

function voxels(terrain: Terrain) {
  const columns = new Map<string, Uint16Array>()
  return (x: number, y: number, z: number) => {
    const cx = chunkOf(x), cz = chunkOf(z), key = columnKey(cx, cz)
    if (!columns.has(key)) {
      const data = terrain.generate(cx, cz)
      new PrefabColumn(data, cx, cz).place(terrain.dock)
      columns.set(key, data)
    }
    return columns.get(key)![columnIndex(localOf(x), y, localOf(z))] ?? Block.Air
  }
}

function walk(path: readonly Vec3[], read: ReturnType<typeof voxels>) {
  const [x, y, z] = path[0]
  const raised = architectureStates.get(read(x, y + 1, z))?.block.form === 'stairs'
  const player = new PlayerController({ position: [x + .5, y + 1 + Number(raised), z + .5], yaw: 0, pitch: 0 }, read)
  for (const [tx, floor, tz] of path.slice(1)) {
    for (let tick = 0; tick <= 100; tick++) {
      const [px, py, pz] = player.pose.position
      const dx = tx + .5 - px, dz = tz + .5 - pz
      if (Math.hypot(dx, dz) < .06 && py >= floor + .95) break
      if (tick === 100) throw new Error(`Blocked on trail from ${player.pose.position} to ${tx},${floor},${tz}`)
      player.pose.yaw = Math.atan2(-dx, -dz)
      player.step({ forward: Math.min(.6, Math.hypot(dx, dz) * 4), strafe: 0, fast: false, descend: false, jump: false }, 1 / 60)
    }
  }
}

const floor = ({ at }: TrailCell) => at

test('a gentler approach crosses the Grauweite in a lit tunnel, on fill and over a short bridge', () => {
  const approach = (version: number) => {
    const terrain = new Terrain('grauweite:Landweg 6~reich', version, 768, 'oval')
    const route = terrain.accessRoutes.find(({ name }) => name === 'Schalenhof der Grauweite')!
    return { terrain, route }
  }
  const elevationChanges = (cells: readonly TrailCell[]) =>
    cells.slice(1).reduce((sum, { at }, i) => sum + Math.abs(at[1] - cells[i].at[1]), 0)
  const { terrain, route: { cells } } = approach(WALKING_GRADE_GENERATOR_VERSION)
  expect(elevationChanges(cells)).toBeLessThan(elevationChanges(approach(METRO_RUNNING_GRADE_GENERATOR_VERSION).route.cells))
  const read = voxels(terrain)
  expect(cells.some(({ at: [x, y, z], nativeY = y, work }) => !work && y >= nativeY + 2 && read(x, y - 1, z) === Block.Stone)).toBe(true)
  expect(cells.filter(cell => cell.work === 'deck').length).toBeGreaterThan(5)
  const tunnel = cells.filter(cell => cell.work === 'tunnel')
  expect(tunnel.length).toBeGreaterThan(12)
  const byColumn = new Map(cells.map(cell => [[cell.at[0], cell.at[2]].join(), cell]))
  const roofOf = (cell: TrailCell) => trailTunnelRoof(cell, (x, z) => byColumn.get([x, z].join()), true)
  let dark = 0
  for (const cell of cells) {
    if (cell.work !== 'tunnel') {
      dark = 0
      continue
    }
    const [x, y, z] = cell.at
    const roof = roofOf(cell)
    for (let head = y + (cell.stair === undefined ? 1 : 2); head < roof; head++) expect(read(x, head, z)).toBe(Block.Air)
    const lit = blocks[read(x, roof, z)]?.light || architectureDirections.some(([dx, dz]) =>
      [1, 2].some(reach => blocks[read(x + dx * reach, roof - 2, z + dz * reach)]?.light))
    dark = lit ? 0 : dark + 1
    expect(dark).toBeLessThan(7)
  }
  walk(cells.map(floor), read)
  walk(cells.map(floor).reverse(), read)
})

test('an alpine climbing route puts recognizable marks at ladder landings', () => {
  const terrain = new Terrain('alpen:Graubünden-3~reich', undefined, 768, 'oval')
  const route = terrain.accessRoutes.find(({ name, cells }) => name === 'Gipfel Morgenhorn' && cells.some(cell => cell.ladder))!
  const read = voxels(terrain)
  const marked = ({ at: [x, y, z] }: TrailCell) => read(x, y, z) === Block.CompassMosaic ||
    architectureDirections.some(([dx, dz]) => read(x + dx, y + 2, z + dz) === Block.GlazedTerracotta)
  const landings = route.cells.flatMap((cell, i) => cell.ladder ? [route.cells.slice(Math.max(0, i - 1), i + 2)] : [])
  expect(landings.length).toBeGreaterThan(0)
  expect(landings.every(cells => cells.some(marked))).toBe(true)
})

test('a named ridge joins two summits and both names appear on the same waymarker', () => {
  const terrain = new Terrain('alpen:Graubünden-3~reich', undefined, 768, 'oval')
  const ridge = terrain.accessRoutes.find(route => route.kind === 'ridge')!
  expect(ridge).toBeDefined()
  const summits = terrain.hikingTrails.filter(trail => trail.name === ridge.from || trail.name === ridge.name)
  expect(summits).toHaveLength(2)
  expect(new Set(summits.map(trail => trail.cross.configuration.get('Gipfelname'))).size).toBe(2)
  const chart = islandTrailChart(terrain, [])
  expect(chart.signs.some(sign => [ridge.from, ridge.name].every(name => sign.directions.some(entry => entry.name === name)))).toBe(true)
  const chartVertices = new Set(chart.paths.flat().map(point => point.join()))
  for (const [x, , z] of [ridge.path[0], ridge.path.at(-1)!]) expect(chartVertices.has([x + .5, z + .5].join())).toBe(true)
  walk(ridge.cells.map(floor), voxels(terrain))
})

test.each([
  ['urban:Quartier 0~normal', 512, 'square'],
  ['nadelwald:Kronen 0~reich', 768, 'wild'],
] as const)('the dock network reaches actual building entrances in %s', (seed, width, shape) => {
  const terrain = new Terrain(seed, TRAIL_NETWORK_GENERATOR_VERSION, width, shape)
  const routes = terrain.accessRoutes.filter(route => route.kind === 'building')
  expect(routes.length).toBeGreaterThanOrEqual(2)
  const [x, y, z] = terrain.dock.trailHead
  expect(routes.every(route => route.path[0].join() === [x, y, z - 1].join())).toBe(true)
  const entries = terrain.prefabs.flatMap(prefab => prefab.accessPoints.map(({ at }) => at.join()))
  expect(routes.every(route => entries.includes(route.path.at(-1)!.join()))).toBe(true)
  const chart = islandTrailChart(terrain, [])
  expect(chart.signs.some(sign => routes.every(route => sign.directions.some(entry => entry.name === route.name)))).toBe(true)
  expect(chart.signs.some(sign => new Set(sign.directions.map(({ dx, dz }) => `${dx},${dz}`)).size > 1)).toBe(true)
  walk(routes[0].path, voxels(terrain))
  expect(new Terrain(seed, TRAIL_NETWORK_GENERATOR_VERSION, width, shape).accessRoutes).toEqual(terrain.accessRoutes)
  expect(new Terrain(seed, LANTERN_TRAILS_GENERATOR_VERSION, width, shape).accessRoutes).toHaveLength(0)
})

test('the engineered passage retains its roof, lights the tunnel and anchors the deck across the gap', () => {
  const terrain = new Terrain('grauweite:Landweg 6~reich', BIOME_TRAILS_GENERATOR_VERSION, 768, 'oval')
  const route = terrain.accessRoutes.find(route => route.name === 'Schalenhof der Grauweite')!
  const tunnel = route.cells.filter(cell => cell.work === 'tunnel')
  const deck = route.cells.filter(cell => cell.work === 'deck')
  expect(tunnel.length).toBeGreaterThan(12)
  expect(deck.length).toBeGreaterThan(8)
  const read = voxels(terrain)
  for (const { at: [x, y, z] } of tunnel) {
    expect(read(x, y + 2, z)).toBe(Block.Air)
    expect(blocks[read(x, y + 5, z)]?.solid).toBe(true)
    expect(terrain.sampleSurface(x, z)[0]).toBe(terrain.surface(x, z))
  }
  expect(tunnel.filter(({ at: [x, y, z] }) => blocks[read(x, y + 4, z)]?.light).length).toBeGreaterThan(2)
  const beams = new Set<number>([Block.WindAshlar, Block.AcaciaLog, Block.Log])
  expect(tunnel.some(({ at: [x, y, z] }) => beams.has(read(x, y + 5, z)))).toBe(true)
  const pillar = deck.find(cell => cell.columnSupport)!
  const [x, y, z] = pillar.at
  expect(read(x, y - 1, z)).toBe(Block.Stone)
  expect(deck.some(({ at: [dx, dy, dz], columnSupport }) => !columnSupport && !blocks[read(dx, dy - 1, dz)]?.solid)).toBe(true)
  walk(route.cells.map(floor), read)
  walk(route.cells.map(floor).reverse(), read)
})

test.each(['temperate', ...Object.keys(biomes)] as IslandBiome[])('the dock has a charted and signposted route in %s', biome => {
  const terrain = new Terrain(`${biome}:Weitblick~reich`, undefined, 512, 'oval', biome)
  const chart = islandTrailChart(terrain, [])
  expect(chart.paths.length).toBeGreaterThan(0)
  const [x, , z] = terrain.dock.trailHead
  expect(chart.signs.some(({ point }) => Math.hypot(point[0] - x, point[1] - z) <= 16)).toBe(true)
})

test('Frostfjord has a walkable slate route and can link major buildings when they are on reachable land', () => {
  const isolated = new Terrain('d4d3692c-5752-4a8a-b93a-354eea5cccf7', BIOME_TRAILS_GENERATOR_VERSION, 512, 'tee', 'frostfjord')
  const lookout = isolated.accessRoutes[0]
  expect(lookout.name).toBe('Fjordblick')
  expect(lookout.cells.filter(cell => cell.surface === Block.SlateAshlar).length).toBeGreaterThan(10)
  walk(lookout.path, voxels(isolated))
  const settled = new Terrain('frostfjord:Weitblick~reich', undefined, 768, 'oval')
  expect(settled.accessRoutes.some(route => route.name === 'Fjordküche im Windschatten')).toBe(true)
})

test('the expedition can reach a ruin over a seeded mix of moss and old cobbles', () => {
  const terrain = new Terrain('nadelwald:Kronen 0~reich', undefined, 768, 'wild')
  const ruins = new Set(terrain.prefabs.filter(p => p.design.family === 'woodland-ruin').map(p => p.design.name))
  const routes = terrain.accessRoutes.filter(route => route.kind === 'building' && ruins.has(route.name))
  expect(routes.length).toBeGreaterThan(0)
  const read = voxels(terrain)
  for (const route of routes) {
    expect(route.overgrown, route.name).toBe(true)
    const surfaces = new Set(route.cells.map(cell => cell.surface))
    expect(surfaces.has(Block.Moss), route.name).toBe(true)
    expect(surfaces.has(Block.MossCobble), route.name).toBe(true)
    walk(route.cells.map(floor), read)
  }
})

test.each([
  ['suedsee:Inselsprung~reich', 768, 'archipelago', 'suedsee'],
  ['sumpf:Weitblick~reich', 768, 'archipelago', 'sumpf'],
  ['d4d3692c-5752-4a8a-b93a-354eea5cccf7', 512, 'tee', 'frostfjord'],
] as const)('the whole prefab set is connected on %s, including flooded sites', (seed, width, shape, biome) => {
  const original = new Terrain(seed, BIOME_TRAILS_GENERATOR_VERSION, width, shape, biome)
  const terrain = new Terrain(seed, SHARED_TRAILS_GENERATOR_VERSION, width, shape, biome)
  expect(terrain.prefabs).toHaveLength(original.prefabs.length)
  expect(terrain.prefabs.every(prefab => prefab.configuration.has('Zugang'))).toBe(true)
  const [x, y, z] = terrain.dock.trailHead
  expect(terrain.accessRoutes.every(route => route.path[0].join() === [x, y, z - 1].join())).toBe(true)
  expect(terrain.accessRoutes.some(route => route.kind === 'dive' && route.name.includes('Tauchplatz'))).toBe(true)
})

test('a suspended stretch is walkable and leaves open water underneath', () => {
  const terrain = new Terrain('suedsee:Inselsprung~reich', SHARED_TRAILS_GENERATOR_VERSION, 768, 'archipelago')
  const spans = terrain.accessRoutes.flatMap(({ cells }) =>
    [...suspendedRanges(cells)].map(([start, end]) => cells.slice(start, end)))
  const bridge = spans.sort((a, b) => b.length - a.length)[0]
  expect(bridge.length).toBeGreaterThan(20)
  const read = voxels(terrain)
  expect(bridge.some(({ at: [x, y, z], columnSupport }) => !columnSupport &&
    !blocks[read(x, y - 1, z)]?.solid && terrain.surface(x, z) < terrain.waterlineAt(x, z))).toBe(true)
  expect(bridge.some(({ at: [x, y, z] }) => [read(x + 1, y + 1, z), read(x - 1, y + 1, z),
    read(x, y + 1, z + 1), read(x, y + 1, z - 1)].some(isBridgeGuard))).toBe(true)
  expect(bridge.some(({ at: [x, y, z] }) => [4, 5, 6, 7, 8].some(dy => [
    read(x + 1, y + dy, z), read(x - 1, y + dy, z), read(x, y + dy, z + 1), read(x, y + dy, z - 1),
  ].some(id => architectureStates.get(id)?.block.design.faces)))).toBe(true)
  walk(bridge.map(floor), read)
  walk(bridge.map(floor).reverse(), read)
})

const bridgeGuards = new Set<number>([Block.HempBridgeGuard, Block.IronBridgeGuard, Block.CopperBridgeGuard])
const isBridgeGuard = (id: number) => bridgeGuards.has(id)

test('biome and seed vary the suspension construction, with continuous sloped cable geometry', () => {
  const designs = ['suedsee', 'alpen', 'kupfercanyon'].flatMap(biome =>
    [0, 1, 2].map(hue => bridgeStyle(biome as IslandBiome, hue)))
  expect(new Set(designs.map(({ cable }) => cable)).size).toBe(3)
  expect(new Set(designs.map(({ span, sag }) => `${span},${sag}`)).size).toBe(3)
  const segment = (from: number, to: number, end: number) => {
    const { y, offset } = cableState(0, from, to)
    const id = Block.HempBridgeCable + offset
    expect(blocks[id].solid).toBe(false)
    const state = architectureStates.get(id)!
    return new Set(state.block.design.faces!(state).flatMap(({ vertices }) =>
      vertices.filter(([x]) => x === end).map(([, height]) => y + height)))
  }
  expect(segment(127, 129, 1)).toEqual(segment(129, 130, 0))
})

test('masonry crosses a short shallow stream while a deep gorge needs suspension', () => {
  const start: Vec3 = [0, 33, 0], end: Vec3 = [22, 33, 0]
  const style = trailMaterials('grauweite', 4, end)
  const crossing = (bed: number) => suspensionTrail(start, end,
    (x, z) => [x, x < 5 || x > 17 ? 33 : bed, z], () => 30, { ...style, bridge: { ...style.bridge, masonry: true } })!
  const stone = crossing(16).filter(({ work }) => work === 'deck')
  expect(stone).toHaveLength(13)
  expect(stone.every(cell => cell.surface === style.stone)).toBe(true)
  expect(stone.filter(cell => cell.columnSupport)).toHaveLength(2)
  const gorge = crossing(-95).filter(({ work }) => work === 'suspension')
  expect(gorge).toHaveLength(13)
  expect(gorge.every(cell => !cell.columnSupport)).toBe(true)
})

function grauweiteCrossing(work: 'deck' | 'tunnel') {
  const seed = 'grauweite:Landweg 10~reich'
  const terrain = new Terrain(seed, SHARED_TRAILS_GENERATOR_VERSION, 768, 'oval')
  const [route] = terrain.accessRoutes.map(({ cells }) => ({ cells, section: cells.filter(cell => cell.work === work) }))
    .sort((a, b) => b.section.length - a.section.length)
  return { seed, terrain, route }
}

test('a generated dryland bridge has its stone deck and matching sandstone parapet', () => {
  const { seed, terrain, route } = grauweiteCrossing('deck')
  const { stone } = trailMaterials(terrain.biome, seedHash(islandLayoutSeed(seed, terrain.version)), route.cells.at(-1)!.at)
  const read = voxels(terrain)
  const bridge = route.section
  expect(bridge.length).toBeGreaterThan(10)
  expect(bridge.every(({ at, surface }) => surface === stone && read(...at) === stone)).toBe(true)
  expect(bridge.some(({ at: [x, y, z] }) => [read(x + 1, y + 1, z), read(x - 1, y + 1, z),
    read(x, y + 1, z + 1), read(x, y + 1, z - 1)].includes(Block.SandstoneBridgeParapet))).toBe(true)
})

test('a route running alongside a trunk joins the last usable station close to its destination', () => {
  const trunk: Vec3[] = Array.from({ length: 25 }, (_, x) => [x, 34, 0])
  const cells: TrailCell[] = trunk.slice(4, 22).map(([x, y]) => ({ at: [x, y, 1] }))
  cells.push({ at: [21, 34, 2] }, { at: [21, 34, 3] })
  const network = new TrailJunctions()
  network.candidates([trunk], cells.at(-1)!.at, () => true, (x, z) => z === 0 && trunk[x] ? { at: trunk[x] } : undefined)
  const joined = network.join(trunk.slice(0, 5), cells)
  expect(joined.prefix).toEqual(trunk.slice(0, 22))
  expect(joined.cells.map(cell => cell.at)).toEqual([[21, 34, 0], [21, 34, 1], [21, 34, 2], [21, 34, 3]])
})

test('the island chart draws a fork and a shared stem once regardless of route direction', () => {
  const dock: Vec3 = [0, 34, 0], fork: Vec3 = [0, 34, -1]
  const east: Vec3 = [1, 34, -1], west: Vec3 = [-1, 34, -1]
  const paths = trailChartLines([[dock, fork, east], [dock, fork, west], [west, fork, dock]])
  expect(paths).toHaveLength(3)
  expect(paths.every(path => path.length === 2 && path.includes(fork))).toBe(true)
})

test('Frostfjord shares more built infrastructure and signs branches back to the dock', () => {
  const seed = 'frostfjord:Efeuwald 2~reich'
  const previous = new Terrain(seed, CONNECTED_PREFABS_GENERATOR_VERSION, 768, 'wild')
  const island = new Terrain(seed, SHARED_TRAILS_GENERATOR_VERSION, 768, 'wild')
  const built = (terrain: Terrain) => new Set(terrain.accessRoutes.flatMap(route => route.cells.map(cell => cell.at.join()))).size
  expect(island.prefabs).toHaveLength(previous.prefabs.length)
  expect(island.accessRoutes).toHaveLength(previous.accessRoutes.length)
  expect(built(island)).toBeLessThan(built(previous))
  const { signs } = islandTrailChart(island, [])
  expect(signs.some(({ directions }) => directions.some(direction => direction.name === 'Bootssteg') &&
    directions.filter(direction => direction.name !== 'Bootssteg').length >= 2 &&
    new Set(directions.map(({ dx, dz }) => [dx, dz].join())).size >= 3)).toBe(true)
  const route = island.accessRoutes.find(({ path, cells }) => path.length - cells.length > 50 && cells.every(cell => !cell.work))!
  expect(route).toBeDefined()
  walk(route.cells.map(floor), voxels(island))
})

test('an ascending tunnel stays clear below its roof and can be walked both ways', () => {
  const { terrain, route } = grauweiteCrossing('tunnel')
  const read = voxels(terrain)
  const cells = new Map(route.cells.map(cell => [[cell.at[0], cell.at[2]].join(), cell]))
  const steps = route.section.filter(cell => cell.stair !== undefined)
  expect(steps.length).toBeGreaterThan(3)
  for (const cell of steps) {
    const [x, y, z] = cell.at
    const roof = trailTunnelRoof(cell, (x, z) => cells.get([x, z].join()))
    expect(read(x, y + 1, z)).toBe(cell.stair)
    for (let head = y + 2; head < roof; head++) expect(read(x, head, z)).toBe(Block.Air)
  }
  const tunnel = route.cells.flatMap((cell, i) => cell.work === 'tunnel' ? [i] : [])
  const [first, last] = [tunnel[0], tunnel.at(-1)!]
  const trail = route.cells.slice(Math.max(0, first - 2), last + 3).map(floor)
  walk(trail, read)
  walk(trail.slice().reverse(), read)
})

test('Rotbruch mounts its portal light in the wall and keeps lights flush across chunk seams', () => {
  const terrain = new Terrain('e922993999f82440', SHARED_TRAILS_GENERATOR_VERSION, 10_000, 'twin', 'rotbruch', 6144)
  const trail = terrain.accessRoutes.find(route => route.name === 'Schlackenfeste')!.cells.filter(({ at: [x, , z] }) =>
    z === 1161 && x >= 1036 && x <= 1065)
  const read = voxels(terrain)
  expect(read(1039, 102, 1159)).toBe(Block.SulfurGlass)
  expect(read(1039, 104, 1161)).toBe(Block.Air)
  for (const [x, roof] of [[1050, 115], [1057, 122], [1064, 129]]) {
    expect(read(x, roof, 1161)).toBe(Block.SulfurGlass)
    expect(read(x, roof - 1, 1161)).toBe(Block.Air)
  }
  walk(trail.map(floor), read)
  walk(trail.map(floor).reverse(), read)
})

test.each([CONNECTED_PREFABS_GENERATOR_VERSION, SHARED_TRAILS_GENERATOR_VERSION])('the Frostfjord quay has anchored cables and hangers in generator %s', version => {
  const island = new Terrain('f5b0a716daf33de2~reich', version, 1024, 'wild', 'frostfjord')
  const route = island.accessRoutes.find(route => route.name.includes('Gletscherkai'))!
  expect(route.cells.some(cell => cell.work === 'suspension')).toBe(true)
  const read = voxels(island)
  const [x, y, z] = route.cells.at(-2)!.at
  for (const side of [-1, 1]) {
    expect(read(x + side, y + 1, z)).toBe(Block.LarchLog)
    expect(read(x + side, y, z)).toBe(Block.LarchBoards)
  }
  const work = new Map([...island.trailWorkBlocks()].map(([at, block]) => [at.join(), block]))
  const cable = (id: number | undefined) => id === undefined ? undefined : architectureStates.get(id)?.block.design.faces
  const rows = new Map<string, { readonly at: Vec3; readonly block: number }[]>()
  for (const [key, block] of work) {
    const at = key.split(',').map(Number) as Vec3
    const [x, , z] = at
    const address = [x, z].join()
    const row = rows.get(address) ?? []
    row.push({ at, block })
    rows.set(address, row)
  }
  const supports = (x: number, y: number, z: number) => {
    const id = work.get([x, Math.floor(y), z].join())
    return id !== undefined && blocks[id]?.solid && !architectureStates.has(id)
  }
  const tips = new Set<number>([Block.HempBridgeTip, Block.IronBridgeTip, Block.CopperBridgeTip])
  let cables = 0, anchoredHangers = 0
  for (const row of rows.values()) for (const { at: [x, y, z], block } of row) {
    if (x < 195 || x > 310 || z < -345 || z > -280) continue
    const faces = cable(block)
    if (!faces) continue
    cables++
    const state = architectureStates.get(block)!
    const vertices = faces(state).flatMap(({ vertices }) => vertices)
    const axis = vertices.some(([px]) => px === 0) ? 0 : 2
    for (const edge of [0, 1]) {
      const heights = vertices.filter(vertex => vertex[axis] === edge).map(([, py]) => py)
      const height = y + (Math.min(...heights) + Math.max(...heights)) * .5
      const nx = x + (axis === 0 ? 2 * edge - 1 : 0), nz = z + (axis === 2 ? 2 * edge - 1 : 0)
      const joinsCable = rows.get([nx, nz].join())?.some(({ block, at }) => {
        const other = architectureStates.get(block)
        if (!other?.block.design.faces) return false
        const join = other.block.design.faces(other).flatMap(({ vertices }) => vertices)
          .filter(vertex => vertex[axis] === 1 - edge).map(([, py]) => py)
        return join.length > 0 && Math.abs(at[1] + (Math.min(...join) + Math.max(...join)) * .5 - height) < 1e-6
      })
      expect(Boolean(joinsCable) || supports(nx, height, nz), `cable ${x},${y},${z} edge ${edge}`).toBe(true)
    }
    const tip = row.find(({ at: [, ty], block }) => ty === y - 1 && tips.has(architectureStates.get(block)?.block.id ?? -1))
    if (tip) {
      anchoredHangers++
      const state = architectureStates.get(tip.block)!
      const top = state.block.shape(state)![0][1][1] + tip.at[1]
      const bottom = y + (Math.min(...vertices.map(([, py]) => py)) + Math.max(...vertices.map(([, py]) => py))) * .5
      expect(top).toBeCloseTo(bottom, 5)
    }
  }
  expect(cables).toBeGreaterThan(30)
  expect(anchoredHangers).toBeGreaterThan(3)
})
