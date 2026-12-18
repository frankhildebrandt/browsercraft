import { afterEach, expect, test, vi } from 'vitest'
import { Minimap } from '../src/ui/minimap'
import type { IslandMapData } from '../src/world/island-map-data'
import { World } from '../src/world/world'

function mapData(side = 512, rows = 256): IslandMapData {
  return { side, rows, pixels: new Uint8ClampedArray(side * rows * 4), heights: new Int16Array(side * rows) }
}

function mountMinimap(load: () => Promise<IslandMapData>) {
  const context = {
    drawImage: vi.fn(), translate: vi.fn(), clearRect() {}, putImageData() {}, save() {}, restore() {},
    beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, stroke() {}, fill() {},
  }
  const canvas = () => ({ width: 192, height: 192, getContext: () => context })
  const panel = { hidden: true }
  const player = { style: { setProperty: vi.fn() } }
  const elements = new Map<string, unknown>([['minimap', panel], ['minimap-canvas', canvas()], ['minimap-player', player]])
  vi.stubGlobal('document', { createElement: canvas, getElementById: (id: string) => elements.get(id) })
  vi.stubGlobal('ImageData', class {})
  return { map: new Minimap({ load }), context, panel, player }
}

afterEach(() => vi.unstubAllGlobals())

test('walking northeast moves the terrain and dock southwest while the arrow turns with the player', async () => {
  const world = new World('map', 'Westwind', [], undefined, false, undefined, 2048, 'oval', 'temperate', 1024)
  const { map, context, panel, player } = mountMinimap(async () => mapData())
  await map.load(world)
  const [dockX, , dockZ] = world.dock.position
  map.render({ position: [dockX, 40, dockZ], yaw: 0 })
  expect(panel.hidden).toBe(false)
  expect(context.translate).toHaveBeenLastCalledWith(96, 96)
  const [, left, top, width, depth] = context.drawImage.mock.lastCall!
  expect(width).toBe(2048)
  expect(depth).toBe(1024)
  expect(left).toBe(96 + world.terrain.minX - dockX)
  expect(top).toBe(96 + world.terrain.minZ - dockZ)

  map.render({ position: [dockX + 30, 40, dockZ - 15], yaw: Math.PI / 2 })
  expect(context.translate).toHaveBeenLastCalledWith(66, 111)
  expect(player.style.setProperty).toHaveBeenLastCalledWith('--heading', `${-Math.PI / 2}rad`)
})

test('an interrupted load cannot hide the chart after re-entering the island', async () => {
  const world = new World('map', 'Westwind', [], undefined, false, undefined, 256)
  let interrupt!: () => void
  const pending = new Promise<IslandMapData>((_resolve, reject) => { interrupt = () => reject(new Error('Abbruch')) })
  const load = vi.fn<() => Promise<IslandMapData>>().mockReturnValueOnce(pending).mockResolvedValue(mapData(256, 256))
  const { map, panel } = mountMinimap(load)
  const first = map.load(world)
  map.clear()
  await map.load(world)
  interrupt()
  await first
  map.render({ position: [0, 40, 0], yaw: 0 })
  expect(panel.hidden).toBe(false)
})

test('the minimap marks both berths on the island and only the central rocket on a moon', async () => {
  for (const biome of ['temperate', 'kratermeer'] as const) {
    const world = new World('map', 'Westwind~rakete', [], undefined, false, undefined, 256, 'oval', biome)
    const { map, context } = mountMinimap(async () => mapData(256, 256))
    await map.load(world)
    map.render({ position: world.dock.station!.rocket, yaw: 0 })
    expect(context.translate).toHaveBeenCalledWith(96, 96)
    expect(context.translate).toHaveBeenCalledTimes(biome === 'temperate' ? 2 : 1)
  }
})

test('the station and the pier stay distinguishable on a zoomed-out chart', async () => {
  const world = new World('map', 'Westwind~rakete', [], undefined, false, undefined, 4096, 'oval', 'temperate')
  const { map, context } = mountMinimap(async () => mapData(256, 256))
  await map.load(world)
  map.render({ position: world.dock.position, yaw: 0 })
  const [[x, y], [pierX, pierZ]] = context.translate.mock.calls
  expect([pierX, pierZ]).toEqual([96, 96])
  expect(Math.hypot(x - pierX, y - pierZ)).toBeGreaterThanOrEqual(18)
  expect(Math.sign(x - pierX)).toBe(Math.sign(world.dock.station!.x - world.dock.centerX))
})
