import { BlockSurfaceDetail } from '../../src/render/block-surface-detail'
import { hiresPixels } from '../../src/render/materials/hires-pixels'
import { SIMULATION_STEP } from '../../src/game/island-simulation'
import { readGraphics } from '../../src/render/graphics-quality'
import { Renderer } from '../../src/render/renderer'
import { Block } from '../../src/world/block-ids'
import { columnKey } from '../../src/world/grid'
import type { Vec3 } from '../../src/world/grid'
import { meshColumn } from '../../src/world/mesher'
import { meshLayers } from '../../src/world/mesh/priority'
import { islandOverview } from '../../src/world/terrain-overview'
import { MESH_NEIGHBORS } from '../../src/world/water-level'
import { IslandWeather } from '../../src/world/weather'
import type { World } from '../../src/world/world'
import { linerModel } from '../../src/world/liner-model'
import { passageShot, sceneLiner } from './passage-shot'
import type { BuiltScene, SceneView } from './scene'

/** Time of day for views that do not set one. */
export const DEFAULT_TIME = 108

function uploadColumns(renderer: Renderer, world: World, eyeY?: number) {
  const snapshots = new Map(Array.from(world.columns, ([key, { x, z }]) => [key, world.meshData(x, z)!]))
  const depth: (() => void)[] = []
  for (const [key, { x, z }] of world.columns) {
    const data = snapshots.get(key)!
    const neighbors = MESH_NEIGHBORS.map(([dx, dz]) => snapshots.get(columnKey(x + dx, z + dz)))
    const plan = eyeY === undefined ? undefined : meshLayers(data, neighbors, eyeY)
    renderer.setColumn(x, z, meshColumn(data, neighbors, x, z, world.width, plan?.surface, world.depth))
    if (plan?.depth.length) depth.push(() => renderer.appendColumn(x, z, meshColumn(data, neighbors, x, z, world.width, plan.depth, world.depth)))
  }
  return () => { for (const append of depth.splice(0)) append() }
}

/** Keep one atlas, WebGL context and set of chunk meshes for every camera of a built scene. */
export class SceneStage {
  readonly canvas = document.createElement('canvas')
  readonly renderer: Renderer
  private readonly weather: IslandWeather
  private previewRadius?: number
  private uploaded?: 'surface' | 'complete'
  private complete?: () => void
  private linerLaunched = false

  constructor(private readonly built: BuiltScene, width: number, height: number) {
    const { world } = built.scene
    this.canvas.style.width = width + 'px'
    this.canvas.style.height = height + 'px'
    document.body.append(this.canvas)
    const detail = new BlockSurfaceDetail({ bake: hiresPixels })
    this.renderer = new Renderer(this.canvas, detail, built.lod
      ? (world, palette, quality) => islandOverview(world.terrain, palette, quality)
      : undefined)
    this.renderer.setMooring(world.dock.moored)
    if (built.lod) {
      this.renderer.setLodQuality(built.lod)
      this.renderer.setIsland(world)
    }
    this.weather = new IslandWeather(world.seed, world.terrain.worldBiome)
    this.renderer.setNpcs(built.npcs?.figures ?? [])
    for (const { npc, text } of built.npcs?.speech ?? []) this.renderer.npcSay(npc, text)
    const mobs = built.mobs
    if (mobs) {
      this.renderer.fights.sync(mobs.figures)
      this.renderer.fights.select(mobs.selected)
      for (const event of mobs.events ?? []) this.renderer.fights.event(event, '')
    }
  }

  /** Apply the island preview, metro, graphics profile and mesh stage a view asks for. */
  prepare(view: SceneView) {
    const { renderer, built: { scene: { world }, lod, detailDistance } } = this
    if (this.previewRadius !== view.previewRadius) {
      this.previewRadius = view.previewRadius
      renderer.setIsland(this.previewRadius === undefined && lod ? world : undefined, this.previewRadius)
    }
    renderer.setVoyage(view.voyage, view.avatar ?? 'runa')
    renderer.setMetro(view.metro ? world.terrain.metro?.network : undefined)
    renderer.setCablewaySource(view.cableways ? world : undefined)
    renderer.resize(readGraphics(view.graphics ?? {}), detailDistance)
    const stage = view.meshStage ?? 'complete'
    if (this.uploaded && (stage === 'overview' || stage === 'surface' && this.uploaded === 'complete')) {
      for (const { x, z } of world.columns.values()) renderer.removeColumn(x, z)
      this.uploaded = undefined
    }
    if (stage !== 'overview' && !this.uploaded) {
      this.complete = uploadColumns(renderer, world, stage === 'surface' ? view.eye[1] : undefined)
      this.uploaded = stage
    }
    if (stage === 'complete' && this.uploaded === 'surface') {
      this.complete?.()
      this.uploaded = stage
    }
  }

  /** The weather clock a view starts from; `index` keeps successive captures of one scene apart. */
  clock(view: SceneView, index: number) {
    return view.weatherTime ?? 4 + this.built.scene.ticks * SIMULATION_STEP + index
  }

  /**
   * Render one frame of a prepared view from the given camera at the given weather clock.
   * `refresh` re-reads light sources and cloud streets, which the game does only every few frames.
   */
  draw(view: SceneView, eye: Vec3, target: Vec3, clock: number, refresh = true) {
    const { renderer, weather, built: { scene } } = this
    const time = view.time ?? DEFAULT_TIME
    const dx = target[0] - eye[0], dy = target[1] - eye[1], dz = target[2] - eye[2]
    const yaw = Math.atan2(-dx, -dz), pitch = Math.atan2(dy, Math.hypot(dx, dz))
    const submerged = scene.world.submerged(...eye)
    weather.setOverride(view.weather === undefined ? 'clear' : view.weather)
    weather.skyOverride = view.sky ?? null
    weather.effectOverride = view.effect ?? null
    const conditions = weather.sample(clock, time)
    const moment = { time, weatherTime: clock, windTravel: [conditions.east * clock, conditions.south * clock] as [number, number] }
    if (refresh) {
      renderer.clouds.setStreets(scene.simulation.flightAir.streets(eye, moment, conditions), eye)
      renderer.updateFireSources(scene.world, scene.simulation.fire)
    }
    renderer.useHeroFigures(view.heroFigures ?? false)
    renderer.setPeers((view.figures ?? []).map(({ position, yaw, motion = 'Idle', ...figure }, index) =>
      ({ ...figure, id: `figur-${index}`, name: '', pose: { position, yaw, pitch: 0 },
        motion: motion === 'Work' ? 'Idle' : motion, strike: motion === 'Work' ? Math.round(clock * 1000) : 0 })))
    this.renderer.charges.clear()
    this.built.charges.forEach(({ cell, remaining }, id) => this.renderer.charges.add({ id, cell, detonateAt: clock + remaining }))
    const hand = view.hand
    const settle = view.bite === undefined ? 0 : 1
    const equipment = hand === undefined && view.offhandTorch === undefined ? undefined
      : () => renderer.renderHeldItem(hand ?? Block.Air, view.avatar ?? 'runa', clock, settle, 0, view.offhandTorch, view.bite)
    const passage = view.passage && passageShot(scene.world, view.passage, conditions, moment)
    if (passage && !this.linerLaunched) {
      renderer.setLinerModel(linerModel(sceneLiner(scene.world)))
      this.linerLaunched = true
    }
    renderer.setVoyage(passage, view.avatar ?? 'runa')
    if (passage) renderer.render(passage.eye, passage.yaw, passage.pitch, time, clock, false, 0, conditions, scene.world, undefined, passage.eye)
    else renderer.render(eye, yaw, pitch, time, clock, submerged, view.motionStep ?? 0, conditions, scene.world, undefined, eye, equipment)
    return submerged
  }
}
