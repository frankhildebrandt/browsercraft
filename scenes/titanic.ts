import { chunkOf, type Vec3 } from '../src/world/grid'
import { LINER_ID } from '../src/world/liner-port'
import { bridgeTelegraphId, engineTelegraphId } from '../src/blocks/families/engine-telegraph'
import { stopValveId } from '../src/blocks/families/stop-valve'
import { BOW, Deck, Station } from '../src/world/prefabs/island/parts/titanic/frame'
import {
  boilerCentres, engineTelegraphAt, furnaceLevel, harbourFurnaceStation, stopValveAt, throttleAt,
} from '../src/world/prefabs/island/parts/titanic/machinery-plan'
import type { SceneWorld } from '../tools/scenes/scene-world'
import { Terrain } from '../src/world/terrain'
import { defineScene, type SceneFigure } from '../tools/scenes/scene'
import { workshopAvatar } from '../tools/scenes/figure-workshop'
import { restSpot } from '../src/game/rest'

export default defineScene(parameters => {
  const port = parameters.integer('hafen', 9, 0, 1000)
  const steam = parameters.choice('maschine', 'steht', ['steht', 'laeuft']) === 'laeuft'
  const seed = `steppe:Hafen ${port}~reich~liner`
  const terrain = new Terrain(seed, undefined, 512)
  const island = { seed, width: 512, shape: terrain.shape } as const
  const p = terrain.prefabs.find(p => p.design.id === LINER_ID)
  if (!p) throw new Error(`Kein Ozeandampfer auf ${seed}`)
  /** A point in the ship: athwartships X, level above the waterline and station aft of the stem. */
  const point = (x: number, y: number, s: number): Vec3 => {
    const [wx, wy, wz] = p.world(x, y, BOW + s)
    return [wx + .5, wy, wz + .5]
  }
  /** Fire the harbour boiler, open the stop valve, answer the bridge and start both engines. */
  const raiseSteam = (scene: SceneWorld) => {
    const cell = (x: number, y: number, s: number) => p.world(x, y, BOW + s)
    const read = (x: number, y: number, s: number) => scene.world.voxelAt(...cell(x, y, s))
    const boiler = read(...stopValveAt) - stopValveId(0, 0) >> 2
    const answer = engineTelegraphId(read(3, Deck.boat + 1, Station.boatDeckFront - 1) - bridgeTelegraphId(0) + 1)
    for (const dx of [-1, 0, 1]) scene.use(...cell(boilerCentres[boiler] + dx, furnaceLevel, harbourFurnaceStation))
    scene.use(...cell(...stopValveAt))
    while (read(...engineTelegraphAt) !== answer) scene.use(...cell(...engineTelegraphAt))
    if (!scene.use(...cell(...throttleAt))) throw new Error('Die Maschine springt nicht an.')
  }
  /** A passenger resting on the chair or bed at a cell of the ship. */
  const passenger = (avatar: SceneFigure['avatar'], x: number, y: number, s: number): SceneFigure => {
    const cell = p.world(x, y, BOW + s)
    const spot = restSpot(cell, p.writtenBlock(cell) ?? 0, { yaw: 0, pitch: 0 })
    if (!spot) throw new Error(`Kein Sitz und kein Bett bei ${x}, ${y}, ${s}.`)
    return { avatar, position: spot.pose.position, yaw: spot.rest.yaw, rest: spot.rest }
  }
  const day = { time: 150, weather: 'clear', effect: 'none' } as const
  return {
    island, lod: 'standard', detailDistance: 16,
    chunks: { x: [Math.max(chunkOf(terrain.minX), chunkOf(p.minX) - 2), Math.min(chunkOf(terrain.maxX), chunkOf(p.maxX) + 2)],
      z: [Math.max(chunkOf(terrain.minZ), chunkOf(p.minZ) - 2), Math.min(chunkOf(terrain.maxZ), chunkOf(p.maxZ) + 2)] },
    build(scene) {
      scene.advance(60)
      if (steam) raiseSteam(scene)
      return { anker: [p.x, p.y, p.z].join(' / '), lage: p.bearing, szene: [...p.configuration.values()].join(' · ') }
    },
    views: [
      ...([['ablegen', 'departure', 7.5], ['ausfahrt', 'departure', 12.2], ['ueberfahrt', 'sea', 9], ['kielwasser', 'sea', 15], ['einfahrt', 'arrival', 7],
        ['festmachen', 'arrival', 12.4]] as const).map(([name, leg, seconds]) =>
        ({ ...day, name, eye: point(0, 60, 0), target: point(0, 0, 0), passage: { leg, seconds } })),
      { ...day, name: 'steuerbord', eye: point(150, 45, 40), target: point(0, 12, 130) },
      { ...day, name: 'bug', eye: point(60, 30, -60), target: point(0, 14, 60) },
      { ...day, name: 'kai', eye: point(-60, 22, 20), target: point(-10, 12, 110) },
      { ...day, name: 'heck', eye: point(-45, 26, 300), target: point(0, 12, 220) },
      { ...day, name: 'von-oben', eye: point(60, 150, 134), target: point(0, 0, 135) },
      { ...day, name: 'bootsdeck', eye: point(-9, Deck.boat + 2.6, 62), target: point(-10, Deck.boat + 1.5, 110) },
      { ...day, name: 'bruecke', eye: point(5, Deck.boat + 2.6, 62.4), target: point(-2, Deck.boat + 2, 58) },
      { ...day, name: 'promenade', eye: point(12, Deck.A + 2.6, 62), target: point(12, Deck.A + 2, 100) },
      { ...day, name: 'treppe', eye: point(5, Deck.A + 2.6, 94), target: point(0, Deck.A + 1.5, 100) },
      { ...day, name: 'speisesaal', eye: point(-12, Deck.D + 3.4, 108), target: point(6, Deck.D + 1.5, 135) },
      { ...day, name: 'salon', eye: point(-8, Deck.A + 2.6, 119), target: point(4, Deck.A + 1.6, 134) },
      { ...day, name: 'kabine', eye: point(8.2, Deck.C + 2.8, 59.3), target: point(12, Deck.C + 1, 61.5), heroFigures: true, poseTime: .8,
        figures: [passenger(workshopAvatar(0, 1), 13, Deck.C + 1, 59), passenger(workshopAvatar(0, 0), 9, Deck.C + 1, 62)] },
      { ...day, name: 'kabinengang', eye: point(5.5, Deck.C + 2.6, 60), target: point(5.5, Deck.C + 2, 90) },
      { ...day, name: 'kesselraum', eye: point(8, Deck.tankTop + 2.7, 146.4), target: point(-4, Deck.tankTop + 2.2, 151) },
      { ...day, name: 'maschine', eye: point(0, Deck.tankTop + 2.7, 161.4), target: point(4, Deck.tankTop + 5, 175) },
      { ...day, name: 'kurbeln', eye: point(-1.6, Deck.tankTop + 2.9, 163.2), target: point(-6, Deck.tankTop + 2.4, 171) },
      { ...day, weather: 'harbourHaze', name: 'hafendunst', eye: point(-58, 9, 36), target: point(-12, 14, 120) },
      { ...day, name: 'schornsteine', eye: point(70, Deck.roof + 14, 60), target: point(0, Deck.roof + 18, 140) },
      { ...day, name: 'maschine-oben', eye: point(0, Deck.G + 5.6, 163), target: point(5, Deck.tankTop + 4, 174) },
    ],
  }
})
