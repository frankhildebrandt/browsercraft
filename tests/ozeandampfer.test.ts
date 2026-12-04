import { describe, expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { safeCluePlaque } from '../src/blocks/families/brass-plaque'
import { engineCrankId } from '../src/blocks/families/engine-crank'
import { bridgeOrders, bridgeTelegraphId, engineTelegraphId } from '../src/blocks/families/engine-telegraph'
import { safeDialId, safeSymbols } from '../src/blocks/families/purser-safe'
import { stopValveId } from '../src/blocks/families/stop-valve'
import { throttleId } from '../src/blocks/families/engine-throttle'
import { Block } from '../src/world/block-ids'
import { doorStates } from '../src/world/construction'
import { chunkOf, type Vec3 } from '../src/world/grid'
import type { IslandWidth } from '../src/world/island-size'
import { LINER_ID, LINER_ISLAND } from '../src/world/liner-port'
import { isWater } from '../src/world/water-level'
import { linerAppears } from '../src/world/prefabs/island/definitions/shallows/landmarks/ozeandampfer'
import { BOW, Deck, HALF_BEAM, KEEL, LENGTH } from '../src/world/prefabs/island/parts/titanic/frame'
import { MASTHEAD } from '../src/world/prefabs/island/parts/titanic/funnels'
import { halfBreadth } from '../src/world/prefabs/island/parts/titanic/hull-form'
import { carpets } from '../src/world/prefabs/island/parts/titanic/joinery'
import {
  boilerCentres, crankLevel, crankStations, engineCentres, engineTelegraphAt, furnaceLevel, harbourCrownAt,
  harbourFurnaceStation, stopValveAt, throttleAt,
} from '../src/world/prefabs/island/parts/titanic/machinery-plan'
import { strongroomAt } from '../src/world/prefabs/island/parts/titanic/public-rooms'
import { Tweens } from '../src/world/prefabs/island/parts/titanic/tweens'
import { architectureStates } from '../src/world/architecture-blocks'
import { seedHash } from '../src/world/noise'
import { Terrain } from '../src/world/terrain'
import { SceneWorld } from '../tools/scenes/scene-world'

type ShipCell = readonly [x: number, y: number, station: number]

const ports = ['steppe:Hafen 9~reich~liner', 'ZZT4N6C~liner', 'QW3RT7Y~liner'] as const
const QUAY_SIDE = -47

/** Generate the columns round the liner of a liner port and address them in ship coordinates. */
function moor(seed: string) {
  const terrain = new Terrain(seed, undefined, LINER_ISLAND)
  const liner = terrain.prefabs.find(prefab => prefab.design.id === LINER_ID)
  if (!liner) throw new Error(`Kein Dampfer auf ${seed}.`)
  const scene = new SceneWorld({ x: [chunkOf(liner.minX), chunkOf(liner.maxX)], z: [chunkOf(liner.minZ), chunkOf(liner.maxZ)] },
    { seed, width: LINER_ISLAND, shape: terrain.shape })
  const cell = ([x, y, s]: ShipCell): Vec3 => liner.world(x, y, BOW + s)
  const read = (at: ShipCell) => scene.world.voxelAt(...cell(at))
  const use = (at: ShipCell) => scene.use(...cell(at))
  return { scene, liner, read, use }
}

/** Every cell from the quay to the starboard side and from below the keel to the mastheads. */
function* shipCells(): Generator<ShipCell> {
  for (let s = -8; s <= LENGTH + 7; s++) for (let x = QUAY_SIDE; x <= HALF_BEAM + 4; x++) {
    for (let y = KEEL - 2; y <= MASTHEAD; y++) yield [x, y, s]
  }
}

/** Read the three engraved symbols off the plaques, wherever they stand on board. */
function engravedCode(read: (at: ShipCell) => number) {
  const first = safeCluePlaque(0, 0), count = 3 * safeSymbols.length
  const code: number[] = []
  for (const at of shipCells()) {
    const clue = read(at) - first
    if (clue >= 0 && clue < count) code[Math.floor(clue / safeSymbols.length)] = clue % safeSymbols.length
  }
  return code
}

describe('ocean liner', () => {
  test('a liner port always has the liner, a small island never, and other islands one time in six', () => {
    for (const seed of ports) {
      const terrain = new Terrain(seed, undefined, LINER_ISLAND)
      expect(terrain.prefabs.filter(prefab => prefab.design.id === LINER_ID)).toHaveLength(1)
    }
    const berthed = (seed: string, width: IslandWidth = LINER_ISLAND) =>
      new Terrain(seed, undefined, width).prefabs.some(prefab => prefab.design.id === LINER_ID)
    expect(berthed(ports[0], 256)).toBe(false)
    expect(berthed('steppe:Hafen 15~reich')).toBe(true)
    expect(berthed('steppe:Hafen 15~wild')).toBe(false)
    expect(berthed('steppe:Hafen 0~reich')).toBe(false)
    let appearing = 0
    for (let index = 0; index < 1200; index++) appearing += Number(linerAppears(seedHash(`Hafen ${index}`)))
    expect(appearing / 1200).toBeGreaterThan(.12)
    expect(appearing / 1200).toBeLessThan(.21)
  })

  test.each(ports)('%s: nothing aboard or on the quay gives way and the hull stays dry', { timeout: 120_000 }, seed => {
    const { scene, read } = moor(seed)
    const cells = [...shipCells()]
    const before = cells.map(read)
    scene.advance(600)
    const fallen = cells.filter((at, index) => before[index] !== Block.Air && !isWater(before[index]) && read(at) === Block.Air)
    expect(fallen.slice(0, 12).map(at => `${blocks[before[cells.indexOf(at)]].name} ${at.join(',')}`)).toEqual([])
    const flooded: string[] = []
    for (let s = 4; s < LENGTH - 12; s++) for (let y = Deck.tankTop + 1; y < 0; y++) {
      for (let x = 1 - halfBreadth(s, y); x < halfBreadth(s, y); x++) if (isWater(read([x, y, s]))) flooded.push(`${x},${y},${s}`)
    }
    expect(flooded.slice(0, 12)).toEqual([])
  })

  test.each(ports)('%s: firing the harbour boiler and answering the bridge sets the engines turning', seed => {
    const { read, use } = moor(seed)
    const boiler = read(stopValveAt) - stopValveId(0, 0) >> 2
    const order = read([3, Deck.boat + 1, 59]) - bridgeTelegraphId(0)
    expect(order).toBeGreaterThanOrEqual(0)
    expect(order).toBeLessThan(bridgeOrders.length)
    expect(read(harbourCrownAt)).toBe(Block.FunnelCrown)
    const cranks = engineCentres.flatMap(x => crankStations.map((s): ShipCell => [x, crankLevel, s]))
    const turning = () => cranks.filter(at => read(at) === engineCrankId(read(at) - Block.EngineCrank, true)).length
    expect(cranks.every(at => read(at) === engineCrankId(read(at) - Block.EngineCrank, false))).toBe(true)

    expect(use(stopValveAt)).toBe(false)
    const furnaces = [-1, 0, 1].map((dx): ShipCell => [boilerCentres[boiler] + dx, furnaceLevel, harbourFurnaceStation])
    for (const furnace of furnaces) {
      expect(read(furnace)).toBe(Block.BoilerFurnace)
      expect(use(furnace)).toBe(true)
    }
    expect(use(throttleAt)).toBe(false)
    expect(use(stopValveAt)).toBe(true)
    expect(read(stopValveAt)).toBe(stopValveId(0, 0, true))
    expect(read(harbourCrownAt)).toBe(Block.FunnelCrown + 1)

    expect(use(throttleAt)).toBe(false)
    while (read(engineTelegraphAt) !== engineTelegraphId(order + 1)) expect(use(engineTelegraphAt)).toBe(true)
    expect(use(throttleAt)).toBe(true)
    expect(read(throttleAt)).toBe(throttleId(0, read(throttleAt) - throttleId(0, 0, true), true))
    expect(turning()).toBe(cranks.length)

    expect(use(throttleAt)).toBe(true)
    expect(turning()).toBe(0)
  })

  test.each(ports)('%s: the three plaques open the purser\'s safe in front of the chest', seed => {
    const { read, use } = moor(seed)
    const [x, y, s] = strongroomAt
    const door: ShipCell = [x, y, s + 1]
    const dials = [-1, 0, 1].map((dx): ShipCell => [x + dx, y + 1, s + 1])
    expect(read(strongroomAt)).toBe(Block.Chest)
    expect(blocks[read(door)].solid).toBe(true)
    const code = engravedCode(read)
    expect(code).toHaveLength(3)
    expect(dials.map(read)).not.toEqual(code.map(safeDialId))
    expect(use(door)).toBe(false)
    dials.forEach((dial, wheel) => {
      while (read(dial) !== safeDialId(code[wheel])) expect(use(dial)).toBe(true)
    })
    expect(use(door)).toBe(true)
    expect(blocks[read(door)].solid).toBe(false)
    expect(blocks[read(door)].name).toBe('Tresor des Zahlmeisters · offen')
  })

  test('decks, lamps and stairs leave headroom for a figure', () => {
    const HEADROOM = 3
    for (const { level, top } of Object.values(Tweens)) expect(top - level).toBeGreaterThanOrEqual(HEADROOM)
    const { read } = moor(ports[0])
    const solid = (at: ShipCell) => blocks[read(at)]?.solid === true
    const low: string[] = []
    for (const [x, y, s] of shipCells()) {
      const block = read([x, y, s])
      const stairs = architectureStates.get(block)?.block.form === 'stairs'
      const lamp = block === Block.ElectricLamp && y > Deck.G && x >= -HALF_BEAM
      const blocked = stairs ? [1, 2, 3].some(up => solid([x, y + up, s])) : lamp && solid([x, y - 1, s])
      if (blocked) low.push(`${blocks[block].name} ${x},${y},${s}`)
    }
    expect(low.slice(0, 12)).toEqual([])
  })

  test('rugs lie on a deck that carries a figure and every cabin has a door', () => {
    const { read } = moor(ports[0])
    const afloat: string[] = []
    let doors = 0
    for (const [x, y, s] of shipCells()) {
      const block = read([x, y, s])
      if (doorStates[block]) doors++
      if (carpets.some(rug => rug === block) && blocks[read([x, y - 1, s])]?.solid !== true) afloat.push(`${blocks[block].name} ${x},${y},${s}`)
    }
    expect(afloat.slice(0, 12)).toEqual([])
    expect(doors).toBeGreaterThan(600)
  })

  test('the world seed changes the harbour scene and the puzzle', () => {
    const ships = ports.map(seed => {
      const { read } = moor(seed)
      return [read(stopValveAt) - stopValveId(0, 0) >> 2, read([3, Deck.boat + 1, 59]), ...engravedCode(read)].join(' ')
    })
    expect(new Set(ships).size).toBe(ports.length)
  })
})
