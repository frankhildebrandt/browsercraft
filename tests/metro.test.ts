import { expect, test } from 'vitest'
import { Room } from '../server/room'
import { AchievementProgress } from '../src/game/achievements/journal'
import { metroDoor, metroDoorOffset, metroObstacle, metroPathClear } from '../src/game/metro-collisions'
import { blocks } from '../src/blocks/catalog'
import { bodyClear, PlayerController } from '../src/game/player'
import { turnWithWagon } from '../src/game/metro-view'
import type { Input, ServerMessage } from '../src/multiplayer/protocol'
import { Block } from '../src/world/block-ids'
import { columnVoxel } from '../src/world/column-voxels'
import { canFall } from '../src/world/block-gravity'
import { GENERATOR_VERSION, METRO_GENERATOR_VERSION, METRO_NETWORK_GENERATOR_VERSION, METRO_TRAINS_GENERATOR_VERSION, chunkOf, localOf } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { metroStairs, metroTransferLevel, stairCell } from '../src/world/metro/stairs'
import { metroWagonGap, metroWagons, type MetroStop } from '../src/world/metro/network'
import { gradedSegments, openAir, railHeight } from '../src/world/metro/grades'
import { metroSeat, metroTimetable } from '../src/world/metro/timetable'
import { metroTurnRadius, pointOnTurn, railTurn } from '../src/world/metro/rail-turn'
import { Terrain } from '../src/world/terrain'

const terrainFor = () => new Terrain('suedsee:Kiesel', GENERATOR_VERSION, 256, 'wild')

function terrainReader(terrain: Terrain) {
  const columns = new Map<string, ReturnType<Terrain['generateColumn']>>()
  return (x: number, y: number, z: number) => {
    const dock = terrain.dock.voxel(x, y, z)
    if (dock !== undefined) return dock
    const cx = chunkOf(x), cz = chunkOf(z), key = `${cx},${cz}`
    let column = columns.get(key)
    if (!column) columns.set(key, column = terrain.generateColumn(cx, cz))
    return columnVoxel({ ...column, oceanFloor: column.oceanFloor ?? undefined }, localOf(x), y, localOf(z))
  }
}

/** Drive the same player movement as the game from tread to tread, including switchback turns. */
function walkStairs(read: ReturnType<typeof terrainReader>, stop: MetroStop, up: boolean) {
  const { rows, bottom } = metroStairs(stop)
  const way: Vec3[] = [stop.entrance]
  const flights = stop.straightStairs ? [...rows].reverse() : rows.filter(({ u }) => u >= -4 && u <= 5)
  let lane = (flights[0].low + flights[0].high) / 2
  const append = (u: number, y: number, v: number) => {
    const [x, , z] = stairCell(stop, u, y, v)
    way.push([x + .5, y, z + .5])
  }
  const landing = stop.straightStairs ? flights[0].u + 2 : 6
  append(landing, stop.entrance[1], 2)
  append(landing, stop.entrance[1], lane)
  append(landing - 1, stop.entrance[1], lane)
  for (const [index, row] of flights.entries()) {
    append(row.u, row.y + 1, lane)
    const next = flights[index + 1]
    if (!next) continue
    const nextLane = (next.low + next.high) / 2
    if (row.high - row.low > 2) {
      append(row.u, row.y + 1, nextLane)
      lane = nextLane
    }
  }
  if (stop.straightStairs) append(5, bottom[1], 0)
  if (up) way.reverse()
  expect(Math.abs(walk(read, way)[1] - (up ? stop.entrance : bottom)[1])).toBeLessThan(.2)
}

function walk(read: ReturnType<typeof terrainReader>, way: Vec3[]) {
  const player = new PlayerController({ position: [...way[0]], yaw: 0, pitch: 0 }, read)
  for (const [x, , z] of way.slice(1)) {
    let remaining = 25 + Math.ceil(Math.hypot(x - player.pose.position[0], z - player.pose.position[2]) * 15)
    while (Math.hypot(x - player.pose.position[0], z - player.pose.position[2]) > .11 && remaining-- > 0) {
      player.pose.yaw = Math.atan2(player.pose.position[0] - x, player.pose.position[2] - z)
      player.step({ forward: 1, strafe: 0, fast: false, jump: false, descend: false }, 1 / 60)
    }
    expect(remaining, `route at ${x}, ${z}, player ${player.pose.position.join(', ')}`).toBeGreaterThan(0)
  }
  return player.pose.position
}

test('seeded lines serve each stop on two tracks and both stairs directions are walkable', () => {
  const terrain = terrainFor()
  const network = terrain.metro!.network
  expect(network).toEqual(terrainFor().metro!.network)
  const [line] = network.lines
  expect(line.track.at(-1)).toEqual(line.track[0])
  expect(line.stops.filter(stop => stop.returning).map(stop => stop.id)).toEqual(network.stops.map(stop => stop.id).reverse())
  for (let i = 1; i < line.track.length; i++) {
    const [x, z] = line.track[i], [ax, az] = line.track[i - 1]
    expect(Number(x === ax) + Number(z === az)).toBe(1)
  }
  const hub = network.stops.find(stop => stop.hub)!
  const [dx, , dz] = terrain.dock.trailHead
  expect(Math.hypot(dx - hub.entrance[0], dz - hub.entrance[2])).toBeLessThan(55)
  const read = terrainReader(terrain)
  for (const stop of network.stops) {
    for (const rail of [stop.rail, stop.oppositeRail!]) expect(read(Math.floor(rail[0]), rail[1], Math.floor(rail[2]))).toBe(stop.axis === 0 ? Block.MetroRailX : Block.MetroRailZ)
    walkStairs(read, stop, false)
    walkStairs(read, stop, true)
    const [x, y, z] = metroStairs(stop).bottom
    const visited = walkable(read, [x, z], y)
    const table = metroTimetable(line)
    for (const rail of [stop.rail, stop.oppositeRail!]) {
      const [rx, , rz] = rail
      const across = (rail === stop.rail ? 1 : -1) * stop.side * 2
      const door = [Math.floor(rx) + (stop.axis === 1 ? across : 0),
        Math.floor(rz) + (stop.axis === 0 ? across : 0)].join(',')
      expect(visited.has(door), `no access to door at ${door} in ${stop.name}`).toBe(true)
    }
    const frame = table.frame(0, table.arrival(0, stop.id, .1) + .15)
    expect(frame.stop).toBe(stop.id)
  }
  expect(new Terrain('suedsee:Kiesel', METRO_GENERATOR_VERSION, 256, 'wild').metro!.network.stops.every(stop => !stop.oppositeRail)).toBe(true)
})

function walkable(read: ReturnType<typeof terrainReader>, origin: [number, number], y: number) {
  const queue: [number, number][] = [origin]
  const visited = new Set([origin.join(',')])
  for (let i = 0; i < queue.length && i < 10000; i++) {
    const [x, z] = queue[i]
    for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const next: [number, number] = [x + dx, z + dz]
      const [nx, nz] = next, key = next.join(',')
      if (visited.has(key) || read(nx, y, nz) !== Block.Air ||
        !bodyClear([nx + .5, y, nz + .5], read) ||
        bodyClear([nx + .5, y - .025, nz + .5], read)) continue
      visited.add(key)
      queue.push(next)
    }
  }
  return visited
}

test('equal-level corridors descend only for crossings and the interchange is walkable', () => {
  const terrain = new Terrain('urban:Kiesel', METRO_NETWORK_GENERATOR_VERSION, 5120, 'wild', 'urban', 3072)
  const { lines, stops } = terrain.metro!.network
  expect(lines.map(line => line.kind)).toEqual(['north-south', 'east-west', 'ring'])
  expect(new Set(lines.map(line => line.height)).size).toBe(1)
  const transfers = stops.filter(stop => stop.transfer)
  expect(transfers).toHaveLength(4)
  const read = terrainReader(terrain)
  for (const stop of transfers) {
    walkStairs(read, stop, false)
    const level = metroTransferLevel(stop)
    const { port, rows } = metroStairs(stop)
    const lower = rows.find(row => row.y === level - 1 && row.low === -1 && row.high === 5)!
    const [x, , z] = stairCell(stop, lower.u, level, 2)
    expect(walkable(read, [x, z], level).has(port!.join(','))).toBe(true)
    const partner = transfers.find(other => other.interchange === stop.interchange && other !== stop)!
    expect(walkable(read, port!, level).has(metroStairs(partner).port!.join(','))).toBe(true)
    expect(Math.abs(partner.rail[1] - stop.rail[1])).toBeGreaterThanOrEqual(14)
  }
})

test('Eulenkap has a distributed named network with a working ring and a surfaced track', () => {
  const terrain = new Terrain('GB3Z4US~reich', METRO_NETWORK_GENERATOR_VERSION, 10000, 'wild', 'gipsduenen')
  const { lines, stops } = terrain.metro!.network
  expect(stops.length).toBeGreaterThanOrEqual(35)
  for (const [i, stop] of stops.entries()) {
    expect(stop.name).not.toMatch(/^Inland/)
    for (const other of stops.slice(i + 1)) {
      if (stop.interchange !== undefined && stop.interchange === other.interchange) continue
      expect(Math.hypot(stop.rail[0] - other.rail[0], stop.rail[2] - other.rail[2])).toBeGreaterThan(80)
      expect(stop.name).not.toBe(other.name)
    }
  }
  const circle = lines.find(line => line.kind === 'ring')!
  expect(circle.reverse?.track.at(-1)).toEqual(circle.reverse?.track[0])
  const reverse = circle.reverse!
  for (let i = 1; i < reverse.track.length; i++) {
    const [x, z] = reverse.track[i], [ax, az] = reverse.track[i - 1]
    expect(Number(x === ax) + Number(z === az)).toBe(1)
  }
  const table = metroTimetable(circle)
  const firstCar = table.arrival(0, circle.stops[0].id, 0) + .05
  expect(table.frame(0, firstCar).position).toEqual(stops[circle.stops[0].id].rail)
  expect(table.frame(table.cars - 1, table.arrival(table.cars - 1, reverse.stops[0].id, 0) + .05).position)
    .toEqual(stops[reverse.stops[0].id].oppositeRail)
  const surfaceLine = lines.find(line => line.surface)!
  const { area: [left, top, right, bottom], height } = surfaceLine.surface!
  const [x, z] = [Math.round((left + right) / 2), Math.round((top + bottom) / 2)]
  expect(railHeight(surfaceLine, x, z)).toBe(height)
  const read = terrainReader(terrain)
  expect([Block.MetroRailX, Block.MetroRailZ]).toContain(read(x, height, z))
  expect(read(x, height + 4, z)).toBe(Block.Air)
  const straight = stops.find(stop => stop.straightStairs)!
  const { rows } = metroStairs(straight)
  expect(rows.length).toBeGreaterThanOrEqual(18)
  expect(new Set(rows.map(row => row.ascent)).size).toBe(1)
  walkStairs(read, straight, false)
  walkStairs(read, straight, true)
})

test.each([
  ['suedsee:Kiesel', 256, 'wild', 'suedsee', GENERATOR_VERSION],
  ['GB3Z4US~reich', 10000, 'wild', 'gipsduenen', METRO_NETWORK_GENERATOR_VERSION],
  ['GB3Z4US~reich', 10000, 'archipelago', 'sonnengeoden', METRO_NETWORK_GENERATOR_VERSION],
] as const)('the dock entrance of %s (%s blocks, %s, %s) is walkable', (seed, size, shape, biome, version) => {
  const terrain = new Terrain(seed, version, size, shape, biome)
  const { stops, dockPath } = terrain.metro!.network
  const hub = stops.find(stop => stop.dockAccess)!
  expect(hub?.name).toBe('Bootssteg')
  const [x, y, z] = hub.dockAccess!
  const [ex, ey, ez] = hub.entrance.map(Math.floor)
  const endX = ex + (hub.axis === 0 ? 2 : 0), endZ = ez + (hub.axis === 1 ? 2 : 0)
  const last = dockPath!.findIndex(({ at: [px, , pz] }) => px === endX && pz === endZ)
  expect(last).toBeGreaterThan(0)
  const way = dockPath!.slice(0, last + 1).map(({ at: [px, py, pz] }): Vec3 => [px + .5, py + 1, pz + .5])
  const read = terrainReader(terrain)
  expect(read(x, y + 4, z)).toBe(Block.SlateAshlar)
  expect(read(x, y + 2, z)).toBe(Block.Air)
  way.unshift([x + .5, y + 1, z + 1.5])
  way.push(hub.entrance)
  expect(Math.abs(walk(read, way)[1] - ey)).toBeLessThan(.2)
}, 120000)

test('Alpen stops connect to existing paths, neighboring tracks share a platform, and grades have lights', () => {
  const terrain = new Terrain('GB3Z4US~reich', GENERATOR_VERSION, 10000, 'archipelago', 'alpen')
  const { lines, stops } = terrain.metro!.network
  const trailStops = stops.filter(stop => stop.trail)
  const [service] = lines
  const timetable = metroTimetable(service)
  const firstStop = service.stops[0].id
  expect(timetable.journey(0, timetable.arrival(0, firstStop, 0) + .1, 4)).toEqual({
    previous: firstStop, atStation: true, upcoming: service.stops.slice(1, 5).map(visit => visit.id),
  })
  expect(stops.length).toBeLessThan(28)
  expect(trailStops.length).toBeGreaterThan(stops.length * .65)
  expect(lines.some(line => line.mountain?.length)).toBe(true)
  for (const stop of stops) {
    expect(railHeight(lines[stop.line], stop.rail[0] - .5, stop.rail[2] - .5)).toBe(stop.rail[1])
  }
  const read = terrainReader(terrain)
  for (const stop of trailStops) {
    const [x, y, z] = stairCell(stop, 11 + (stop.trailApproach ?? 0), stop.entrance[1], 2)
    const entry = terrain.dockTrailAt(x, z)
    expect(entry?.at[1]).toBe(y - 1)
    expect(entry?.stair).toBeUndefined()
    expect(metroPathClear(read, [x + .5, y, z + .5], stop.entrance), `${stop.name}: ${stop.entrance} → ${[x, y, z]}`).toBe(true)
  }
  for (const stop of stops.filter(stop => stop.wide)) {
    const line = lines[stop.line]
    for (const [track, rail] of [stop.rail, stop.oppositeRail!].entries()) {
      for (const wagon of metroWagons(line)) {
        const position = [...rail] as Vec3
        position[stop.axis * 2] += metroWagonGap(line.style) * wagon
        const frame = { position, yaw: stop.axis === 0 ? Math.PI / 2 : 0 }
        expect(bodyClear(metroDoor(frame, stop), read), `${stop.name} Gleis ${track + 1} Wagen ${wagon}`).toBe(true)
      }
    }
  }
  const [a, b] = stops.filter(stop => stop.sharedPlatform)
  expect(a?.interchange).toBeDefined()
  expect(b?.interchange).toBe(a.interchange)
  const door = (stop: MetroStop) => {
    const returning = stop.sharedPlatform === 'returning'
    const position = returning ? stop.oppositeRail! : stop.rail
    const frame = { position, yaw: stop.axis === 0 ? Math.PI / 2 : 0, returning: returning || undefined } as const
    const landing = metroDoor(frame, stop, -2.14)
    expect(metroDoorOffset(landing, stop, returning)).toBe(-2.14)
    return landing
  }
  const entry = door(a), exit = door(b)
  expect(Math.hypot(entry[0] - exit[0], entry[2] - exit[2])).toBeLessThan(7)
  expect(metroPathClear(read, entry, exit)).toBe(true)
  expect(walk(read, [entry, exit])[1]).toBe(entry[1])
  const rampLights = lines.flatMap(line => line.track.slice(1).flatMap((to, i) => {
    const from = line.track[i]
    const segments = gradedSegments(line, from, to)
    if (segments.length < 2) return []
    const axis = from[0] === to[0] ? 1 : 0
    return segments.filter(part => !part.exposed).flatMap(part => {
      const low = Math.min(part.from[axis], part.to[axis])
      const high = Math.max(part.from[axis], part.to[axis])
      const along = Math.ceil(low / 8) * 8
      if (along > high) return []
      const y = part.y + (line.style === 1 ? 6 : 5)
      const at: Vec3 = axis === 0 ? [along, y, part.from[1]] : [part.from[0], y, along]
      return [at]
    })
  }))
  expect(rampLights.length).toBeGreaterThan(4)
  expect(rampLights.slice(0, 12).filter(([x, y, z]) => [0, 1, 2].some(i => read(x, y + i, z) === Block.MetroCeilingLight)).length)
    .toBeGreaterThan(8)
  expect(blocks[Block.MetroCeilingLight].light).toBeDefined()
  expect(canFall(Block.MetroCeilingLight)).toBe(false)
}, 120000)

test('an overland corridor adds a stop served in both directions with a walk-in platform', () => {
  const legacy = new Terrain('Altstadt~reich', METRO_TRAINS_GENERATOR_VERSION, 7680, 'oval', 'urban').metro!.network
  const terrain = new Terrain('Altstadt~reich', GENERATOR_VERSION, 7680, 'oval', 'urban')
  const { lines, stops } = terrain.metro!.network
  const stop = stops.find(stop => stop.surface)!
  expect(legacy.stops.some(stop => stop.surface)).toBe(false)
  expect(stops).toHaveLength(legacy.stops.length + 1)
  expect(stop.id).toBe(legacy.stops.length)
  const line = lines[stop.line], timetable = metroTimetable(line)
  const visits = line.stops.filter(visit => visit.id === stop.id)
  expect(visits.map(visit => Boolean(visit.returning))).toEqual([false, true])
  const read = terrainReader(terrain)
  let after = 0
  for (const rail of [stop.rail, stop.oppositeRail!]) {
    const arrival = timetable.arrival(0, stop.id, after)
    const frame = timetable.frame(0, arrival + .1)
    expect(frame.stop).toBe(stop.id)
    expect(frame.position).toEqual(rail)
    expect(bodyClear(metroDoor(frame, stop), read)).toBe(true)
    const [x, y, z] = rail.map(Math.floor)
    expect(openAir(line, x, z)).toBe(true)
    expect(read(x, y, z)).toBe(stop.axis === 0 ? Block.MetroRailX : Block.MetroRailZ)
    expect(read(x, y + 6, z)).toBe(Block.Air)
    after = arrival + 5
  }
  const outside = [...stop.entrance] as Vec3
  const axis = stop.axis * 2
  outside[axis] += Math.sign(outside[axis] - stop.platform[axis])
  expect(read(Math.floor(outside[0]), outside[1] - 1, Math.floor(outside[2]))).not.toBe(Block.Air)
  expect(walk(read, [outside, stop.entrance, stop.platform])[1]).toBeCloseTo(stop.platform[1])
  expect(walk(read, [stop.platform, stop.entrance, outside])[1]).toBeCloseTo(outside[1])
}, 120000)

test('a surface stop can reuse the level of an existing trail', () => {
  const terrain = new Terrain('GB3Z4US~reich', GENERATOR_VERSION, 10000, 'archipelago', 'sonnengeoden')
  const { stops } = terrain.metro!.network
  const stop = stops.find(stop => stop.surface && stop.trail)!
  const [x, y, z] = stop.entrance.map(Math.floor)
  expect(terrain.dockTrailAt(x, z)?.at[1]).toBe(y - 1)
  expect(stop.entrance[1]).toBe(stop.platform[1])
  expect(walk(terrainReader(terrain), [stop.entrance, stop.platform])[1]).toBeCloseTo(y)
}, 120000)

test('three cars stop together and curved rail heads replace the protruding straight tracks', () => {
  const terrain = terrainFor()
  const line = terrain.metro!.network.lines[0]
  const table = metroTimetable(line)
  const time = table.arrival(0, line.stops[0].id, 0) + .1
  const frames = metroWagons(line).map(wagon => table.frame(0, time, wagon))
  expect(frames).toHaveLength(3)
  expect(frames.map(frame => frame.stop)).toEqual(Array(3).fill(line.stops[0].id))
  for (const [i, frame] of frames.entries()) {
    if (i === 0) continue
    const previous = frames[i - 1]
    expect(Math.hypot(frame.position[0] - previous.position[0], frame.position[2] - previous.position[2])).toBeCloseTo(metroWagonGap(line.style))
  }
  const turn = line.track.map((_, index) => railTurn(line.track, index, metroTurnRadius(true))).find(Boolean)!
  const [x, z] = turn.pivot
  expect(pointOnTurn(turn, .5)).not.toEqual([x + .5, z + .5])
  const read = terrainReader(terrain)
  expect(read(x, line.height, z)).toBe(Block.Air)
})

test('the passenger display follows the timetable through a turnaround', () => {
  const { lines: [line] } = terrainFor().metro!.network
  const table = metroTimetable(line)
  const last = line.stops.filter(visit => !visit.returning).at(-1)!
  const time = table.arrival(0, last.id, 0) + .1
  const atPlatform = table.journey(0, time)
  expect(atPlatform.previous).toBe(last.id)
  expect(atPlatform.atStation).toBe(true)
  expect(atPlatform.upcoming[0]).not.toBe(last.id)
  expect(new Set([last.id, ...atPlatform.upcoming]).size).toBeGreaterThan(1)
  expect(table.journey(0, time + 5).atStation).toBe(false)
})

test('a passenger keeps their look relative to the wagon through a curve and incline', () => {
  const previous = { yaw: 2.8, pitch: 0 }, next = { yaw: -2.6, pitch: .18 }
  const forward = turnWithWagon({ yaw: previous.yaw, pitch: 0 }, previous, next)
  expect(forward.yaw).toBeCloseTo(next.yaw)
  expect(forward.pitch).toBeCloseTo(next.pitch)
  const sideways = turnWithWagon({ yaw: previous.yaw + Math.PI / 2, pitch: 0 }, previous, next)
  expect(sideways.yaw).toBeCloseTo(next.yaw + Math.PI / 2)
  expect(sideways.pitch).toBeCloseTo(0)
  const look = { yaw: -1.8, pitch: -.35 }
  const restored = turnWithWagon(turnWithWagon(look, previous, next), next, previous)
  expect(restored.yaw).toBeCloseTo(look.yaw)
  expect(restored.pitch).toBeCloseTo(look.pitch)
})

test('wagon collision leaves clearance on the platform and rejects an obstructed boarding path', () => {
  const terrain = terrainFor()
  const network = terrain.metro!.network
  const line = network.lines[0], table = metroTimetable(line), source = network.stops[line.stops[0].id]
  const frame = table.frame(0, .1)
  const door = metroDoor(frame, source), inside = metroDoor(frame, source, 0)
  expect(metroObstacle(network, door, .1)?.(inside)).toBe(true)
  const read = terrainReader(terrain)
  expect(metroPathClear(read, door, inside)).toBe(true)
  const blocked = metroDoor(frame, source, 1).map(Math.floor)
  expect(metroPathClear((x, y, z) => x === blocked[0] && y === blocked[1] && z === blocked[2]
    ? Block.Stone : read(x, y, z), door, inside)).toBe(false)
})

test('passengers choose when to leave, remain aboard at stops and exit onto the open platform', () => {
  const room = new Room({ code: 'M234567', seed: 'suedsee:Kiesel', generator: GENERATOR_VERSION,
    time: 78, width: 256, shape: 'wild', deltas: [], fires: [] })
  const inbox: Record<string, ServerMessage[]> = { a: [], b: [] }
  const journal = new AchievementProgress()
  const account = 'a'.repeat(64)
  const welcome = room.join('a', { name: 'Frank', avatar: 'runa' }, message => inbox.a.push(message), account,
    { achievementGlobal: journal })
  room.join('b', { name: 'Mira', avatar: 'mira' }, message => inbox.b.push(message))
  const { lines: [line], stops } = welcome.metro!
  const table = metroTimetable(line), from = stops[line.stops[0].id], to = stops[line.stops[1].id]
  const lastMove = (id: string) => inbox[id].filter(message => message.type === 'metro-move').at(-1)
  const poseAt = (position: Vec3) => ({ position, yaw: 0, pitch: 0 })
  const move = (id: string, position: Vec3) => {
    const input: Input = { type: 'input', pose: poseAt(position), movementRevision: 0,
      item: Block.Stone, motion: 'Idle', slot: 0, mine: false, place: false, force: false, target: null }
    room.input(id, input)
  }
  room.command('a', { type: 'metro-board', stop: from.id })
  expect(lastMove('a')).toBeUndefined()
  for (const id of Object.keys(inbox)) {
    move(id, metroDoor(table.frame(0, 0), from))
    room.command(id, { type: 'metro-board', stop: from.id })
  }
  const a = lastMove('a')!.ride!, b = lastMove('b')!.ride!
  expect(a.car).toBe(b.car)
  expect(a.seat).not.toBe(b.seat)
  expect(journal.value('metroStops')).toBe(1)
  expect(journal.value('metroTrips')).toBe(0)
  room.tick(6)
  room.command('a', { type: 'metro-exit' })
  expect(lastMove('a')!.ride).toEqual(a)
  const arrival = table.arrival(a.car, to.id, 6)
  room.tick(arrival - 6 + .1)
  const state = inbox.a.filter(message => message.type === 'state').at(-1)!
  expect(state.peers.find(peer => peer.id === 'a')?.pose.position).toEqual(metroSeat(table.frame(a.car, state.weatherTime), a))
  expect(lastMove('a')!.ride).toEqual(a)
  room.command('a', { type: 'metro-exit' })
  room.command('b', { type: 'metro-exit' })
  expect(lastMove('a')).toMatchObject({ movementRevision: 2, label: to.name })
  expect(lastMove('a')!.ride).toBeUndefined()
  expect(lastMove('b')!.pose.position).not.toEqual(lastMove('a')!.pose.position)
  expect(lastMove('b')!.ride).toBeUndefined()
  expect(journal.value('metroDistance')).toBeGreaterThan(0)
  expect(journal.value('metroTrips')).toBe(1)
  expect(journal.snapshot().earned['global-metroTrips-1']).toBeDefined()
  expect(room.snapshot().achievements?.[account]?.totals.metroStops).toBe(2)
  expect(room.snapshot().achievements?.[account]?.earned['island-metroStops-1']).toBeDefined()
})
